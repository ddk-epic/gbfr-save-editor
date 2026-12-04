import {
  EMPTY_HASH,
  type UnitEntity,
  type Units,
  SAVE_ENTITY,
} from "@gbfr/core";
import type { Draft } from "@gbfr/core/draft";
import {
  DARK_PINCER_FLAGS,
  INVENTORY_TABS,
  ITEM_ACQUIRED,
  ITEM_ACQUIRED_LAST,
  ITEM_COUNT,
  ITEM_FLAGS,
  ITEM_KEY,
} from "./attributes";
import {
  DARK_PINCER,
  treasureCap,
  treasuresBelowTarget,
  uncollectedDarkPincers,
} from "./read";

const ITEM_ENTITIES = 500;

/** Hands out ITEM_ACQUIRED stamps after ITEM_ACQUIRED_LAST. */
export function acquisitions(draft: Draft) {
  const last = draft.of(SAVE_ENTITY).get(ITEM_ACQUIRED_LAST);
  let next = last;
  return {
    /** Stamps the item at `entity` as the latest acquired. */
    stamp: (entity: UnitEntity) => draft.of(entity).set(ITEM_ACQUIRED, ++next),
    /** Writes ITEM_ACQUIRED_LAST, unless nothing was stamped. */
    done: () => {
      if (next !== last) draft.of(SAVE_ENTITY).set(ITEM_ACQUIRED_LAST, next);
    },
  };
}

/** Raises treasures to their counts, marked seen and stamped when never held. */
function raiseTreasures(
  draft: Draft,
  raised: { entity: UnitEntity; count: number }[],
) {
  const stamps = acquisitions(draft);
  for (const { entity, count } of raised) {
    const item = draft.of(entity);
    item.set(ITEM_COUNT, count);
    item.set(ITEM_FLAGS, { fieldNote: true, seen: true });
    if (item.get(ITEM_ACQUIRED) === 0) stamps.stamp(entity);
  }
  stamps.done();
  draft.of(SAVE_ENTITY).set(INVENTORY_TABS, { first: true });
}

/** Raises every treasure except curios to its target count. */
export function maxTreasures(draft: Draft) {
  const below = treasuresBelowTarget(draft);
  if (below.length === 0)
    throw new Error("the treasures are already at their counts");
  raiseTreasures(
    draft,
    below.map(({ entity, target }) => ({ entity, count: target })),
  );
}

const itemEntity = (units: Units, key: string) => {
  for (let entity = 0; entity < ITEM_ENTITIES; entity++)
    if (units.of(entity).get(ITEM_KEY) === key) return entity;
  return undefined;
};

/** Sets one treasure's count, from 0 to its cap. */
export function setTreasureCount(draft: Draft, key: string, count: number) {
  const cap = treasureCap(key);
  if (cap === undefined) throw new Error(`${key} has no count to change`);
  if (!Number.isInteger(count) || count < 0 || count > cap)
    throw new Error(`${key} takes a count from 0 to ${cap}, not ${count}`);
  const entity = itemEntity(draft, key);
  if (entity === undefined) throw new Error(`no item entry for ${key}`);
  const item = draft.of(entity);
  if (count > item.get(ITEM_COUNT)) raiseTreasures(draft, [{ entity, count }]);
  else item.set(ITEM_COUNT, count);
}

/** One more of the item, stamped with the next acquisition counter. */
export function gainItem(draft: Draft, key: string) {
  let entity = itemEntity(draft, key);
  const added = entity === undefined;
  if (entity === undefined) {
    entity = 0;
    while (
      entity < ITEM_ENTITIES &&
      draft.values(ITEM_KEY, entity)?.[0] !== EMPTY_HASH
    )
      entity++;
    if (entity === ITEM_ENTITIES) throw new Error("no empty item entry");
  }
  const stamps = acquisitions(draft);
  const item = draft.of(entity);
  if (added) item.set(ITEM_KEY, key);
  item.set(ITEM_COUNT, item.get(ITEM_COUNT) + 1);
  stamps.stamp(entity);
  stamps.done();
}

/** One fewer of the item, none when it is not held. */
export function loseItem(draft: Draft, key: string) {
  const entity = itemEntity(draft, key);
  if (entity === undefined) return;
  const count = draft.of(entity).get(ITEM_COUNT);
  if (count > 0) draft.of(entity).set(ITEM_COUNT, count - 1);
}

/** One more of a held item as a reward, marked as a field note and stamped from `stamps`. */
export function rewardItem(
  draft: Draft,
  stamps: ReturnType<typeof acquisitions>,
  item: UnitEntity,
  keyItem: boolean,
) {
  const held = draft.of(item);
  held.set(ITEM_COUNT, held.get(ITEM_COUNT) + 1);
  held.set(ITEM_FLAGS, {
    fieldNote: true,
    ...(keyItem ? { keyItem: true } : {}),
  });
  stamps.stamp(item);
}

export function gainDarkPincers(draft: Draft) {
  const left = uncollectedDarkPincers(draft);
  if (left.length === 0)
    throw new Error("the dark wee pincers are already collected");
  const item = itemEntity(draft, DARK_PINCER);
  if (item === undefined) throw new Error(`no item entry for ${DARK_PINCER}`);
  const stamps = acquisitions(draft);
  for (const entity of left) {
    draft.of(entity).set(DARK_PINCER_FLAGS, { collected: true });
    rewardItem(draft, stamps, item, true);
  }
  stamps.done();
}
