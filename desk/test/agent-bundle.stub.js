import {Principal} from "@icp-sdk/core/principal";
// smoke stub: fake HttpAgent/Actor that answers from a scripted backend
export const HttpAgent = { create: async () => ({}) };
export const Actor = {
  createActor: () => globalThis.__fakeBackend,
  canisterIdOf: () => Principal.fromText("rrkah-fqaaa-aaaaa-aaaaq-cai"),
};
