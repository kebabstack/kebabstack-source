// Private notifications sent by the sponsored Desk agent. The calling Hub owns
// the notification ID. Only a verified, two-person conversation may receive it.
import Array "mo:core/Array";
import Map "mo:core/Map";
import Nat "mo:core/Nat";
import Principal "mo:core/Principal";
import Text "mo:core/Text";
import Time "mo:core/Time";
import Sha256 "mo:sha2/Sha256";

module {
  public type Notice = { id : Nat; email : Text; title : Text; fromApp : Text; url : Text };
  public type Outcome = { status : Text; detail : Text };
  public type Config = { backend : Text; directory : Principal; agent : Text };
  type Member = { memberId : Text; email : Text; active : ?Bool; kind : ?Text; erased : ?Bool };
  type Self = { memberId : Text; active : ?Bool; kind : ?Text; erased : ?Bool };
  type Info = { standard : Text; name : Text; memberCount : Nat; changeSeq : ?Nat };
  type Directory = actor {
    team_info : shared query () -> async Info;
    team_my_member : shared query () -> async ?Self;
    team_signin_bindings : shared query () -> async [{
      principal : Text; memberId : Text; kind : Text; expiresAtNs : Nat;
      scopes : ?[{ appId : Text; access : Text }]
    }];
    team_members_page : shared query (Nat, Nat) -> async { members : [Member]; total : Nat; next : ?Nat }
  };
  type Result = { ok : Bool; id : Text; message : Text };
  type Chat = actor {
    myAccess : shared query () -> async { memberId : ?Text; role : Text };
    searchPeople : shared query { q : Text; limit : Nat } -> async {
      hasMore : Bool; rows : [{ memberId : Text; email : Text; active : Bool }]
    };
    openDm : shared Text -> async Result;
    getChannel : shared query Text -> async ?{
      id : Text; kind : Text; visibility : Text; dmPeerId : Text; joined : Bool;
      archived : Bool; canPost : Bool; e2e : Bool; memberCount : Nat
    };
    postMessage : shared (Text, Text, Text, [Text], Text) -> async Result;
    listMessagesPage : shared query (Text, Text, Nat) -> async {
      older : Bool; rows : [{ id : Text; channelId : Text; author : Text; kind : Nat; replyTo : Text; text : Text; via : Text; deleted : Bool }]
    }
  };
  type Attempt = { config : Config; conversation : Text; before : Text };
  // Keep a compact terminal receipt, including across upgrades and Hub rebinds.
  // An unknown outcome keeps its original destination. Never issue a second post.
  type State = { #sent; #attempt : Attempt; #closed : Outcome };
  type Entry = { fingerprint : Blob; var state : ?State };
  public type Ledger = Map.Map<Text, Entry>;
  public func init() : Ledger = Map.empty();
  func outcome(status : Text, detail : Text) : Outcome = { status; detail };
  func retry() : Outcome = outcome("retry", "OpenMessaging delivery is temporarily unavailable.");
  func unknown() : Outcome = outcome("unconfirmed", "The private message was submitted. Its delivery could not be confirmed.");
  public func status(ledger : Ledger, hub : Principal, id : Nat) : ?Outcome {
    let entry = ledger.get(Principal.toText(hub) # "/" # Nat.toText(id)) ?? (return null);
    switch (entry.state) {
      case (?#sent) ?outcome("sent", "");
      case (?#attempt _) ?unknown();
      case (?#closed result) ?result;
      case null null;
    }
  };
  // Both upstream gates return these refusals before creating a DM or appending
  // a message. Deliberately do not classify other "try again" (e.g. DLP) text.
  func throttled(result : Result) : Bool =
    not result.ok and result.id == "" and (
      result.message == "Slow down — too many channels/DMs at once" or
      result.message == "Slow down — you're sending messages too fast"
    );
  func throttle() : Outcome = outcome("retry", "OpenMessaging is rate limiting the Desk agent. Retry later.");
  func mailbox(value : Text) : Text = Text.toLower(Text.trim(value, #char ' '));
  func marker(key : Text) : Text = "\n\n[Kebabstack notice " # key # "]";
  func plain(t : Text) : Text {
    // The native backend expands @groups and picked mentions from message
    // text even with an empty mentions vector. Keep notification text inert.
    Text.replace(Text.replace(Text.replace(t, #char '@', "@\u{200b}"), #char '\r', " "), #char '\n', " ")
  };
  func safeUrl(url : Text) : Bool {
    if (url == "") return true;
    let rest = Text.stripStart(url, #text "https://") ?? (return false);
    let host = rest.split(#predicate(func c = c == '/' or c == '#' or c == '?')).next() ?? "";
    host != "" and url.size() <= 500 and not url.contains(#predicate(func c = c <= ' ' or c == '\u{7f}' or c == '@' or c == '\\' or c == '<' or c == '>'))
  };

  type Lookup = { #ok : { memberId : Text; revision : Info }; #stop : Outcome };
  func recipient(dir : Directory, api : Chat, cfg : Config, email : Text) : async* Lookup {
    let first = await (with timeout = 20) dir.team_info();
    if (first.standard != "team-directory" or first.name != "Open Team" or first.changeSeq == null or first.memberCount == 0 or first.memberCount > 20_000)
      return #stop(outcome("failed", "The configured OpenTeam directory cannot certify this recipient."));
    let own = (await (with timeout = 20) dir.team_my_member()) ?? (return #stop(retry()));
    if (own.memberId != cfg.agent or own.kind != ?"agent" or own.active != ?true or own.erased == ?true) return #stop(retry());
    let start = Time.now();
    let ids = Map.empty<Text, Bool>();
    var cursor = 0;
    var match : ?Member = null;
    label scan loop {
      let page = await (with timeout = 20) dir.team_members_page(cursor, 200);
      if (Time.now() - start > 90_000_000_000 or page.total != first.memberCount or page.members.size() == 0 or page.members.size() > 200) return #stop(retry());
      cursor += page.members.size();
      if (cursor > page.total or page.next != (if (cursor == page.total) null else ?cursor)) return #stop(retry());
      for (m in page.members.values()) {
        if (m.memberId == "" or m.memberId.size() > 200 or ids.containsKey(m.memberId)) return #stop(retry());
        ids.add(m.memberId, true);
        if (m.erased != ?true and mailbox(m.email) == email) {
          if (match != null) return #stop(outcome("skipped", "The recipient address is ambiguous in OpenTeam."));
          match := ?m
        }
      };
      if (cursor == page.total) break scan;
    };
    let m = match ?? (return #stop(outcome("skipped", "No eligible recipient in OpenTeam.")));
    if (m.active != ?true or (m.kind != ?"employee" and m.kind != ?"contractor") or m.memberId == cfg.agent)
      return #stop(outcome("skipped", "No eligible recipient in OpenTeam."));
    let found = await (with timeout = 20) api.searchPeople({ q = email; limit = 100 });
    if (found.hasMore) return #stop(outcome("skipped", "OpenMessaging could not uniquely verify the recipient."));
    var exact = 0;
    var matching = false;
    for (p in found.rows.values()) {
      if (mailbox(p.email) == email) {
        exact += 1;
        if (p.memberId == m.memberId and p.active) matching := true
      }
    };
    if (exact != 1 or not matching) return #stop(outcome("skipped", "The two directories do not uniquely identify the same active recipient."));
    #ok({ memberId = m.memberId; revision = first })
  };

  func confirm(entry : Entry, key : Text, attempt : Attempt, current : () -> ?Config) : async* Outcome {
    if (current() != ?attempt.config) return unknown();
    let api : Chat = actor(attempt.config.backend);
    try {
      let access = await (with timeout = 20) api.myAccess();
      if (access.memberId != ?attempt.config.agent or access.role != "member") return unknown();
      if (current() != ?attempt.config) return unknown();
      let page = await (with timeout = 20) api.listMessagesPage(attempt.conversation, attempt.before, 50);
      for (r in page.rows.values()) {
        if (r.channelId == attempt.conversation and r.author == attempt.config.agent and r.kind == 9 and r.via == "" and r.replyTo == "" and not r.deleted and r.text.endsWith(#text(marker(key)))) {
          entry.state := ?#sent;
          return outcome("sent", "")
        }
      };
      // Another reader or the original post may have confirmed while we waited.
      switch (entry.state) {
        case (?#sent) return outcome("sent", "");
        case (?#attempt current) {
          if (current == attempt) {
            let before = if (page.older and page.rows.size() > 0) page.rows[0].id else "";
            entry.state := ?#attempt({ attempt with before })
          }
        };
        case _ {};
      };
      unknown()
    } catch (_) { unknown() }
  };

  public type Readiness = { ok : Bool; detail : Text };
  func unavailable(detail : Text) : Readiness = { ok = false; detail };
  public func ready(cfg : Config, self : Principal, current : () -> ?Config) : async* Readiness {
    let api : Chat = actor(cfg.backend);
    let dir : Directory = actor(Principal.toText(cfg.directory));
    try {
      let access = await (with timeout = 20) api.myAccess();
      if (access.memberId != ?cfg.agent or access.role != "member")
        return unavailable("Grant the sponsored Desk agent member access to OpenMessaging and synchronize its directory.");
      let info = await (with timeout = 20) dir.team_info();
      if (info.standard != "team-directory" or info.name != "Open Team" or info.changeSeq == null or info.memberCount == 0 or info.memberCount > 20_000)
        return unavailable("The configured OpenTeam directory cannot verify recipient identities.");
      let own = (await (with timeout = 20) dir.team_my_member()) ?? (return unavailable("OpenTeam does not recognize Desk as an active agent."));
      if (own.memberId != cfg.agent or own.active != ?true or own.erased == ?true or own.kind != ?"agent")
        return unavailable("OpenTeam and OpenMessaging must recognize the same active Desk agent.");
      // An effective app role alone does not prove that a narrowed key can write.
      let bindings = await (with timeout = 20) dir.team_signin_bindings();
      let principal = Principal.toText(self);
      var found = false;
      for (binding in bindings.values()) {
        if (binding.principal == principal and binding.expiresAtNs > Time.now()) {
          if (found or binding.kind != "agent" or binding.memberId != cfg.agent)
            return unavailable("The Desk key does not have a unique active agent binding.");
          let scopes = binding.scopes ?? (return unavailable("The Desk agent needs an explicit OpenMessaging write scope."));
          if (not scopes.any(func scope = (scope.appId == "open-messaging" or scope.appId == "Open Messaging") and scope.access == "write"))
            return unavailable("Grant the Desk agent OpenMessaging write access in OpenTeam.");
          found := true
        }
      };
      if (not found) return unavailable("Approve the Desk canister key for the sponsored OpenTeam agent.");
      if (current() != ?cfg) return unavailable("The Desk binding changed during verification. Retry.");
      { ok = true; detail = "" }
    } catch (_) { unavailable("Desk could not verify its OpenMessaging and OpenTeam connections. Retry when both services are available.") }
  };

  public func deliver(ledger : Ledger, hub : Principal, n : Notice, current : () -> ?Config) : async* Outcome {
    let key = Principal.toText(hub) # "/" # Nat.toText(n.id);
    if (n.id == 0 or n.email.size() > 254 or n.fromApp.size() > 200 or n.title.size() > 200 or n.url.size() > 500)
      return outcome("failed", "Invalid Hub notification.");
    let fingerprint = Sha256.fromBlob(#sha256, to_candid(n));
    let entry = switch (ledger.get(key)) {
      case (?prior) {
        if (prior.fingerprint != fingerprint) return outcome("failed", "This Hub notification ID already identifies a different notice.");
        prior
      };
      case null {
        let created : Entry = { fingerprint; var state = null };
        ledger.add(key, created);
        created
      };
    };
    func close(r : Outcome) : Outcome {
      switch (entry.state) {
        case (?#sent) return outcome("sent", "");
        case (?#attempt _) return unknown();
        case (?#closed prior) return prior;
        case null {};
      };
      if (r.status == "failed" or r.status == "skipped") entry.state := ?#closed(r);
      r
    };
    switch (entry.state) {
      case (?#sent) return outcome("sent", "");
      case (?#closed result) return result;
      case (?#attempt a) return await* confirm(entry, key, a, current);
      case null {};
    };
    let cfg = current() ?? (return retry());
    let email = mailbox(n.email);
    if (email == "" or n.title == "" or not safeUrl(n.url))
      return close(outcome("failed", "Invalid notification address, title, or HTTPS link."));
    let api : Chat = actor(cfg.backend);
    let dir : Directory = actor(Principal.toText(cfg.directory));
    let attempt : Attempt = try {
      let access = await (with timeout = 20) api.myAccess();
      if (access.memberId != ?cfg.agent or access.role != "member") return retry();
      let who = switch (await* recipient(dir, api, cfg, email)) { case (#ok member) member; case (#stop result) return close(result) };
      if ((await (with timeout = 20) dir.team_info()) != who.revision or current() != ?cfg) return retry();
      let dm = await (with timeout = 20) api.openDm(who.memberId);
      if (throttled(dm)) return throttle();
      if (not dm.ok or dm.id == "") return close(outcome("skipped", "OpenMessaging did not allow a direct message to this recipient."));
      let ch = (await (with timeout = 20) api.getChannel(dm.id)) ?? (return retry());
      if (ch.id != dm.id or ch.memberCount != 2 or ch.kind != "dm" or ch.visibility != "private" or ch.dmPeerId != who.memberId or not ch.joined or ch.archived or ch.e2e or not ch.canPost)
        return close(outcome("failed", "OpenMessaging did not verify a writable private conversation with this recipient."));
      if ((await (with timeout = 20) dir.team_info()) != who.revision) return retry();
      { config = cfg; conversation = dm.id; before = "" }
    } catch (_) { return retry() };
    if (current() != ?cfg) return retry();
    // The last check and durable claim are in ONE synchronous segment. A
    // concurrent invocation which resolved the same address cannot also post.
    switch (entry.state) {
      case (?#sent) return outcome("sent", "");
      case (?#closed result) return result;
      case (?#attempt a) return await* confirm(entry, key, a, current);
      case null {};
    };
    let body = "Kebabstack · " # plain(n.fromApp) # "\n" # plain(n.title) # (if (n.url == "") "" else "\n" # n.url) # marker(key);
    entry.state := ?#attempt(attempt);
    try {
      let r = await (with timeout = 30) api.postMessage(attempt.conversation, body, "", [], "");
      if (r.ok and r.id != "") {
        entry.state := ?#sent;
        return outcome("sent", "")
      };
      if (throttled(r)) {
        entry.state := null;
        return throttle()
      };
      if (not r.ok) {
        let result = outcome("failed", "OpenMessaging declined the private notification.");
        entry.state := ?#closed(result);
        return result
      }
    } catch (_) {};
    await* confirm(entry, key, attempt, current)
  }
}
