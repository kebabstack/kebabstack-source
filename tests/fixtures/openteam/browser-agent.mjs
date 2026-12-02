// Local browser harness only. Production UI calls are relayed to isolated
// PocketIC actors. This AuthClient simulates the passkey ceremony.
class Principal {
  constructor(value) {
    this.value = value;
  }
  toText() {
    return this.value;
  }
  toString() {
    return this.value;
  }
  static fromText(value) {
    return new Principal(value);
  }
}
const revive = (value) => {
  if (Array.isArray(value)) return value.map(revive);
  if (!value || typeof value !== 'object') return value;
  if (value.fixturePrincipal) return Principal.fromText(value.fixturePrincipal);
  if (value.fixtureBytes) return Uint8Array.from(value.fixtureBytes);
  return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, revive(v)]));
};
export const HttpAgent = { create: async (options) => ({ signed: Boolean(options.identity) }) };
export const Actor = {
  createActor: (_idl, { agent, canisterId }) =>
    new Proxy(
      {},
      {
        get: (_, method) =>
          method === 'then'
            ? undefined
            : async (...args) =>
                revive(await window.localCanisterCall(String(canisterId), agent.signed, method, args)),
      }
    ),
  canisterIdOf: () => Principal.fromText(window.testHubId),
};
export const AuthClient = {
  create: async () => ({
    isAuthenticated: async () => sessionStorage.getItem('fixture-passkey') === 'yes',
    login: async ({ onSuccess }) => {
      sessionStorage.setItem('fixture-passkey', 'yes');
      onSuccess();
    },
    logout: async () => sessionStorage.removeItem('fixture-passkey'),
    getIdentity: () => ({ getPrincipal: () => Principal.fromText(window.testHubKey) }),
  }),
};
