import doesUserExistWithEmailQuery from "#data/queries/doesUserExistWithEmail.sql";
import doesUserExistWithIdQuery from "#data/queries/doesUserExistWithId.sql";
import getUserByEmailQuery from "#data/queries/getUserByEmail.sql";
import getUserByIdQuery from "#data/queries/getUserById.sql";
import registerUserQuery from "#data/queries/registerUser.sql";
import { database } from "./database.ts";

export function doesUserExistWithEmail(email: string) {
  return doesUserExistWithEmailQuery.runSync(database(), { email });
}
export function doesUserExistWithId(id: number) {
  return doesUserExistWithIdQuery.runSync(database(), { id });
}

export async function registerUser(email: string) {
  return registerUserQuery.runSync(database(), {
    email,
  });
}

export async function getUserByEmail(email: string) {
  return getUserByEmailQuery.runSync(database(), { email });
}

export async function getUserById(id: number) {
  return getUserByIdQuery.runSync(database(), { id });
}
