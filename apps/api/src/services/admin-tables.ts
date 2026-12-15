import type { AdminTable, TableInput } from '@comanda/shared';
import { HttpError, isDuplicateKeyError, notFound } from '../errors.js';
import { generateTableCode, Table, type TableDoc } from '../models/index.js';

const toDto = (table: TableDoc & { _id: unknown }): AdminTable => ({
  id: String(table._id),
  number: table.number,
  code: table.code,
  active: table.active,
});

const tableNotFound = () => notFound('TABLE_NOT_FOUND', 'La mesa no existe');

/** El número de mesa es único: si ya existe, se responde con un error claro en vez de un 500. */
async function withUniqueNumber<T>(action: () => Promise<T>): Promise<T> {
  try {
    return await action();
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      throw new HttpError(409, 'TABLE_NUMBER_TAKEN', 'Ya hay una mesa con ese número');
    }
    throw error;
  }
}

export async function listTables(): Promise<AdminTable[]> {
  return (await Table.find().sort({ number: 1 }).lean()).map(toDto);
}

export async function createTable(input: TableInput): Promise<AdminTable> {
  return withUniqueNumber(async () => toDto((await Table.create(input)).toObject()));
}

export async function updateTable(id: string, input: TableInput): Promise<AdminTable> {
  return withUniqueNumber(async () => {
    const table = await Table.findByIdAndUpdate(
      id,
      { $set: input },
      { returnDocument: 'after', lean: true },
    );
    if (!table) throw tableNotFound();
    return toDto(table);
  });
}

/** Cambia el código del QR: el impreso anterior deja de funcionar. */
export async function renewTableCode(id: string): Promise<AdminTable> {
  const table = await Table.findByIdAndUpdate(
    id,
    { $set: { code: generateTableCode() } },
    { returnDocument: 'after', lean: true },
  );
  if (!table) throw tableNotFound();
  return toDto(table);
}

export async function deleteTable(id: string): Promise<void> {
  if (!(await Table.findByIdAndDelete(id))) throw tableNotFound();
}
