// Read a single human identity by immutable ID (or a unique Okta mailbox on enrollment).
// Directory import policy and the hygiene of unrelated directory mailboxes do not affect sign-in.
import Int "mo:core/Int";
import Iter "mo:core/Iter";
import Nat "mo:core/Nat";
import Map "mo:core/Map";
import Principal "mo:core/Principal";
import Text "mo:core/Text";
import Time "mo:core/Time";
import OpenTeam "OpenTeam";

module {
  public type Member = { memberId : Text; email : Text; active : ?Bool; erased : ?Bool; kind : ?Text };
  public type Binding = { memberId : Text; kind : Text; principal : Text; expiresAtNs : Nat };
  public type Info = OpenTeam.Info and { leaseSeq : ?Nat; configSeq : ?Nat };
  public func supported(i : Info) : Bool {
    if (not OpenTeam.supported(i)) return false;
    let parts = Text.split(i.version, #char '.').toArray();
    (Nat.fromText(parts[1]) ?? 0) >= 31
  };
  public type Provider = actor {
    team_info : shared query () -> async Info;
    team_members_page : shared query (Nat, Nat) -> async { members : [Member]; next : ?Nat; total : Nat };
    team_signin_bindings : shared query () -> async [Binding];
    team_redeem_code : shared (Text, Text) -> async { ok : Bool; memberId : Text };
  };
  public type Identity = { memberId : Text; email : Text; upstream : Text; until : Int };
  public type Result = { #ok : Identity; #err : Text };
  public func read(p : Provider, memberId : Text, mail : Text) : async Result {
    let started = Time.now();
    try {
      let info = await (with timeout = 20) p.team_info();
      if (not supported(info)) return #err("Unsupported OpenTeam directory version or size.");
      var candidate : ?Member = null;
      var cursor = 0;
      var pagesRead = 0;
      let ids = Map.empty<Text, Bool>();
      label pages loop {
        if (Time.now() - started > 90_000_000_000 or pagesRead >= 100) return #err("Directory read timed out. Retry sign-in.");
        pagesRead += 1;
        let page = await (with timeout = 20) p.team_members_page(cursor, 200);
        if (page.total != info.memberCount or page.members.size() > 200 or cursor + page.members.size() > page.total) return #err("Incomplete OpenTeam directory. Retry sign-in.");
        for (m in page.members.values()) {
          if (m.memberId == "" or m.memberId.size() > 200 or ids.containsKey(m.memberId)) return #err("Invalid or duplicate OpenTeam member ID.");
          ids.add(m.memberId, true);
          if (m.active == ?true and m.erased != ?true and (m.kind == ?"employee" or m.kind == ?"contractor")) {
            if ((memberId != "" and m.memberId == memberId) or (memberId == "" and mail != "" and m.email.size() <= 254 and Text.toLower(Text.trim(m.email, #char ' ')) == mail)) {
              if (candidate != null) return #err("Several eligible OpenTeam profiles match. Enter your immutable OpenTeam member ID.");
              candidate := ?m;
            };
          };
        };
        cursor += page.members.size();
        switch (page.next) {
          case null { if (cursor != page.total) return #err("Incomplete OpenTeam directory."); break pages };
          case (?n) { if (n != cursor or n >= page.total or page.members.size() == 0) return #err("Invalid OpenTeam directory cursor.") };
        };
      };
      let who = candidate ?? (return #err("No matching active OpenTeam employee or contractor. Check your member ID."));
      if (who.email.size() > 254) return #err("Invalid OpenTeam profile.");
      let bindings = await (with timeout = 20) p.team_signin_bindings();
      if (bindings.size() > 20_000) return #err("OpenTeam binding list exceeds the supported size.");
      var live : ?Binding = null;
      for (b in bindings.values()) if (b.memberId == who.memberId and b.kind == "member" and b.expiresAtNs > Time.now()) {
        if (live != null or b.principal == "" or b.principal.size() > 63 or b.principal == "2vxsx-fae" or b.principal == "aaaaa-aa") return #err("OpenTeam has no unique primary human sign-in.");
        live := ?b;
      };
      let binding = live ?? (return #err("This OpenTeam profile needs an active primary human sign-in."));
      for (b in bindings.values()) if (b.principal == binding.principal and b.memberId != who.memberId and b.expiresAtNs > Time.now()) return #err("OpenTeam sign-in is ambiguous.");
      let after = await (with timeout = 20) p.team_info();
      if (after != info or Time.now() - started > 90_000_000_000 or Time.now() >= binding.expiresAtNs) return #err("OpenTeam changed while reading. Retry sign-in.");
      #ok({ memberId = who.memberId; email = Text.toLower(Text.trim(who.email, #char ' ')); upstream = binding.principal; until = Int.min(binding.expiresAtNs, started + 300_000_000_000) });
    } catch (_) { #err("Cannot verify the configured OpenTeam directory. Retry when it is available.") };
  };
  public func service(p : Principal) : Provider = actor(Principal.toText(p));
}
