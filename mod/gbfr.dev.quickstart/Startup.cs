using System.Diagnostics;
using Reloaded.Memory.Sigscan;
using Reloaded.Mod.Interfaces;
using Reloaded.Mod.Interfaces.Internal;

using IReloadedHooks = Reloaded.Hooks.ReloadedII.Interfaces.IReloadedHooks;

namespace gbfr.dev.quickstart;

public class Startup : IMod
{
    // BehaviorPlayerBase's hit calculation, vtable slot 11 (FUN_1409dd3e0)
    private const string CalculateHitSignature =
        "55 41 57 41 56 41 55 41 54 56 57 53 48 81 EC 48 01 00 00 48 8D AC 24 ?? ?? ?? ?? C5 78 29 BD ?? ?? ?? ?? " +
        "C5 78 29 B5 ?? ?? ?? ?? C5 78 29 AD ?? ?? ?? ?? C5 78 29 A5 ?? ?? ?? ?? C5 ?? ?? ?? ?? " +
        "C5 ?? ?? ?? ?? C5 ?? ?? ?? ?? C5 ?? ?? ?? ?? C5 ?? ?? ?? ?? C5 ?? ?? ?? ?? 48 C7 45 18 ?? ?? ?? ?? 4C 89 C3";

    // BehaviorPlayerBase's stun calculation (FUN_1409deba0)
    private const string CalculateStunSignature =
        "55 41 57 41 56 41 54 56 57 53 48 81 EC 20 01 00 00 48 8D AC 24 ?? ?? ?? ?? C5 78 29 AD ?? ?? ?? ??";

    // ExActRun's update, vtable slot 3 (FUN_1427e75c0); read for the session global
    private const string RunUpdateSignature =
        "41 56 56 57 53 48 83 EC 68 48 89 CE 48 8B 79 F8 48 8B 87 78 32 00 00 C5 FA 10 80 54 04 00 00";

    // BehaviorPlayerBase's update, vtable slot 24 (FUN_1409fa830)
    private const string PlayerUpdateSignature =
        "56 57 48 81 EC A8 00 00 00 C5 F8 29 BC 24 ?? ?? ?? ?? C5 F8 29 B4 24 ?? ?? ?? ?? 48 89 CE E8 ?? ?? ?? ?? 48 8B 46 28";

    // ReceptionQuestFlow's update (FUN_142011d30)
    private const string FlowUpdateSignature =
        "55 41 57 41 56 41 55 41 54 56 57 53 48 81 EC ?? ?? 00 00 48 8D AC 24 80 00 00 00 " +
        "C5 ?? 29 ?? ?? ?? 00 00 C5 ?? 29 ?? ?? ?? 00 00 C5 ?? 29 ?? ?? ?? 00 00 C5 ?? 29 ?? ?? ?? 00 00 C5 ?? 29 ?? ?? ?? 00 00 " +
        "C5 ?? 29 ?? ?? ?? 00 00 C5 ?? 29 ?? ?? ?? 00 00 C5 ?? 29 ?? ?? ?? 00 00 C5 ?? 29 ?? ?? ?? 00 00 C5 ?? 29 ?? ?? ?? 00 00 " +
        "48 C7 85 ?? ?? 00 00 FE FF FF FF 48 89 8D ?? ?? 00 00 44 8B A9 D8 02 00 00 31 FF 41 8D 45 FF 83 F8";

    // ControllerResultGuide's update, vtable slot 31 (FUN_140c322c0)
    private const string GuideUpdateSignature =
        "41 56 56 57 53 48 83 EC 38 48 89 CE 80 B9 00 02 00 00 00 74 ?? 48 8B 86 38 01 00 00";

    // returns a data file parsed into msgpack objects, cached by path (FUN_143bfcac0)
    private const string LoadDataFileSignature =
        "55 41 57 41 56 56 57 53 48 81 EC 88 00 00 00 48 8D AC 24 ?? ?? ?? ?? 48 C7 45 00 ?? ?? ?? ?? 48 89 D7";

    // in the run update: mov rax, [session global]
    private const int SessionMov = 0xCA, SessionDisp = 0xCD, SessionNext = 0xD1;

    private ILogger _logger = null!;
    private IReloadedHooks? _hooks;
    private Settings _settings = null!;
    private Boosts? _boosts;
    private ChestTimer? _chestTimer;
    private ResultTimer? _resultTimer;
    private StartupLogos? _startupLogos;

    public void StartEx(IModLoaderV1 loaderApi, IModConfigV1 modConfig)
    {
        var loader = (IModLoader)loaderApi;
        _logger = (ILogger)loader.GetLogger();
        loader.GetController<IReloadedHooks>()?.TryGetTarget(out _hooks);
        if (_hooks == null)
        {
            _logger.WriteLine("[gbfr.dev.quickstart] Reloaded hooks not available");
            return;
        }
        _settings = Settings.Load(loader.GetDirectoryForModId(modConfig.ModId));
        try
        {
            HookFunctions();
        }
        catch (Exception e)
        {
            _logger.WriteLine($"[gbfr.dev.quickstart] stopped: {e}");
        }
    }

    private unsafe void HookFunctions()
    {
        byte* start = CodeSection(Process.GetCurrentProcess().MainModule!.BaseAddress, out int size);
        var scanner = new Scanner(start, size);
        var hit = scanner.FindPattern(CalculateHitSignature);
        var stun = scanner.FindPattern(CalculateStunSignature);
        var run = scanner.FindPattern(RunUpdateSignature);
        var update = scanner.FindPattern(PlayerUpdateSignature);
        var flow = scanner.FindPattern(FlowUpdateSignature);
        var guide = scanner.FindPattern(GuideUpdateSignature);
        var load = scanner.FindPattern(LoadDataFileSignature);
        if (!hit.Found || !stun.Found || !run.Found || !update.Found || !flow.Found || !guide.Found || !load.Found)
        {
            _logger.WriteLine("[gbfr.dev.quickstart] signatures not found; nothing hooked; is this game version 2.1.1?");
            return;
        }
        nint runUpdate = (nint)start + run.Offset;
        byte* mov = (byte*)runUpdate + SessionMov;
        if (mov[0] != 0x48 || mov[1] != 0x8B || mov[2] != 0x05)
        {
            _logger.WriteLine("[gbfr.dev.quickstart] session global not found; nothing hooked");
            return;
        }
        nint session = runUpdate + SessionNext + *(int*)(runUpdate + SessionDisp);
        _boosts = new Boosts(_hooks!, _settings, _logger, (nint)start + hit.Offset, (nint)start + stun.Offset, (nint)start + update.Offset, session);
        if (_settings.SkipChestTimer)
            _chestTimer = new ChestTimer(_hooks!, _logger, (nint)start + flow.Offset, session);
        if (_settings.SkipResultTimer)
            _resultTimer = new ResultTimer(_hooks!, _logger, (nint)start + guide.Offset, session);
        if (_settings.SkipStartupLogos)
            _startupLogos = new StartupLogos(_hooks!, _logger, (nint)start + load.Offset);
        _logger.WriteLine(
            $"[gbfr.dev.quickstart] hooked: damage x{_settings.DamageMultiplier}, stun x{_settings.StunMultiplier}, speed x{_settings.SpeedMultiplier}, " +
            $"skip chest timer {_settings.SkipChestTimer}, skip result timer {_settings.SkipResultTimer}, " +
            $"skip startup logos {_settings.SkipStartupLogos}");
    }

    // The exe's .text section
    private static unsafe byte* CodeSection(nint module, out int size)
    {
        byte* pe = (byte*)module + *(int*)(module + 0x3C);
        byte* section = pe + 0x18 + *(ushort*)(pe + 0x14);
        for (int i = *(ushort*)(pe + 6); i > 0; i--, section += 0x28)
            if (new ReadOnlySpan<byte>(section, 5).SequenceEqual(".text"u8))
            {
                size = *(int*)(section + 8);
                return (byte*)module + *(int*)(section + 0xC);
            }
        throw new InvalidOperationException("no .text section");
    }

    public void Suspend() { }
    public void Resume() { }
    public void Unload() { }
    public bool CanUnload() => false;
    public bool CanSuspend() => false;
    public Action Disposing => () => { };
}
