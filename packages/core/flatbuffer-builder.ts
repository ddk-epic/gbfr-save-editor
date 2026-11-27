/** Size and writer of one scalar type. */
export interface Element<T> {
  size: number;
  write: (view: DataView, at: number, value: T) => void;
}

const U32: Element<number> = {
  size: 4,
  write: (view, at, value) => view.setUint32(at, value, true),
};
const I32: Element<number> = {
  size: 4,
  write: (view, at, value) => view.setInt32(at, value, true),
};

const INITIAL_SIZE = 0x400;

/** Field index to its vtable slot. */
const slotOf = (field: number) => 4 + field * 2;

/** Bytes that align `size` to `alignment`. */
const paddingFor = (size: number, alignment: number) => -size & (alignment - 1);

/** The game's FlatBuffers builder: back to front, defaults left out, vtables shared. */
export class FlatBufferBuilder {
  private bytes = new Uint8Array(INITIAL_SIZE);
  private view = new DataView(this.bytes.buffer);
  /** Start of the written bytes. */
  private head = INITIAL_SIZE;
  private minAlign = 1;
  private fields: { offset: number; slot: number }[] = [];
  private maxSlot = 0;
  private readonly vtables: number[] = [];

  get size(): number {
    return this.bytes.length - this.head;
  }

  private reserve(size: number): void {
    if (this.head >= size) return;
    let length = this.bytes.length;
    while (length - this.size < size) length *= 2;
    const grown = new Uint8Array(length);
    grown.set(this.bytes.subarray(this.head), length - this.size);
    this.head = length - this.size;
    this.bytes = grown;
    this.view = new DataView(grown.buffer);
  }

  private pad(size: number): void {
    this.reserve(size);
    this.head -= size;
    this.bytes.fill(0, this.head, this.head + size);
  }

  private align(size: number): void {
    this.minAlign = Math.max(this.minAlign, size);
    this.pad(paddingFor(this.size, size));
  }

  /** Aligns so that `length` more bytes end on `alignment`. */
  private preAlign(length: number, alignment: number): void {
    if (length === 0) return;
    this.minAlign = Math.max(this.minAlign, alignment);
    this.pad(paddingFor(this.size + length, alignment));
  }

  private push<T>({ size, write }: Element<T>, value: T): number {
    this.align(size);
    this.reserve(size);
    this.head -= size;
    write(this.view, this.head, value);
    return this.size;
  }

  private pushU32(value: number): number {
    return this.push(U32, value);
  }

  private referTo(offset: number): number {
    this.align(4);
    return this.size - offset + 4;
  }

  /** A vector of scalars. */
  vector<T>(element: Element<T>, values: readonly T[]): number {
    const bytes = values.length * element.size;
    this.preAlign(bytes, 4);
    this.preAlign(bytes, element.size);
    for (let i = values.length - 1; i >= 0; i--) this.push(element, values[i]!);
    return this.pushU32(values.length);
  }

  /** A vector of tables. */
  offsets(offsets: readonly number[]): number {
    this.preAlign(offsets.length * 4, 4);
    for (let i = offsets.length - 1; i >= 0; i--)
      this.pushU32(this.referTo(offsets[i]!));
    return this.pushU32(offsets.length);
  }

  startTable(): number {
    this.fields = [];
    this.maxSlot = 0;
    return this.size;
  }

  private track(field: number): void {
    const slot = slotOf(field);
    this.fields.push({ offset: this.size, slot });
    this.maxSlot = Math.max(this.maxSlot, slot);
  }

  /** A u32 field, left out at 0. */
  addU32(field: number, value: number): void {
    if (value === 0) return;
    this.pushU32(value);
    this.track(field);
  }

  /** An offset field, left out at 0. */
  addOffset(field: number, offset: number): void {
    if (offset === 0) return;
    this.pushU32(this.referTo(offset));
    this.track(field);
  }

  endTable(start: number): number {
    const table = this.push(I32, 0);
    const vtableSize = Math.max(this.maxSlot + 2, 4);
    this.pad(vtableSize);
    const vtable = this.head;
    this.view.setUint16(vtable, vtableSize, true);
    this.view.setUint16(vtable + 2, table - start, true);
    for (const { offset, slot } of this.fields)
      this.view.setUint16(vtable + slot, table - offset, true);

    const shared = this.vtables.find((offset) =>
      this.sameVtable(this.bytes.length - offset, vtable, vtableSize),
    );
    if (shared === undefined) this.vtables.push(this.size);
    else this.head += this.size - table;
    const used = shared ?? this.size;
    this.view.setInt32(this.bytes.length - table, used - table, true);
    return table;
  }

  private sameVtable(at: number, vtable: number, size: number): boolean {
    if (this.view.getUint16(at, true) !== size) return false;
    for (let i = 0; i < size; i++)
      if (this.bytes[at + i] !== this.bytes[vtable + i]) return false;
    return true;
  }

  /** The finished buffer, without file identifier or size prefix. */
  finish(root: number): Uint8Array {
    this.preAlign(4, this.minAlign);
    this.pushU32(this.referTo(root));
    return this.bytes.slice(this.head);
  }
}
