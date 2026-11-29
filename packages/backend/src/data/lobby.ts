import createLobbyQuery from "#data/queries/createLobby.sql";
import doesLobbyExistWithIdQuery from "#data/queries/doesLobbyExistWithId.sql";
import getLobbyByIdQuery from "#data/queries/getLobbyById.sql";
import { randomBytes } from "crypto";
import { database } from "./database.ts";
import { lobbyIdAdjectives, lobbyIdNouns } from "./kitchen_words.ts";

const randomInteger = () => randomBytes(2).readUInt16LE();

const generateAdjective = () => {
  return lobbyIdAdjectives[randomInteger() % lobbyIdAdjectives.length];
};
const generateNoun = () => {
  return lobbyIdNouns[randomInteger() % lobbyIdNouns.length];
};

const generateId = () => {
  return `${generateAdjective()}${generateAdjective()}${generateNoun()}`;
};

function getNextLobbyId() {
  let nextId: string;
  do {
    nextId = generateId();
  } while (doesLobbyExistWithId(nextId));

  return nextId;
}

function doesLobbyExistWithId(id: string) {
  return doesLobbyExistWithIdQuery.runSync(database(), { id });
}

export function createLobby(): string {
  const id = getNextLobbyId();
  createLobbyQuery.runSync(database(), { id, display_name: null });
  return id;
}

export function getLobbyFromDatabaseById(id: string) {
  return getLobbyByIdQuery.runSync(database(), { id });
}
