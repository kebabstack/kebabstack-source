// Open Messaging member transport. The Desk canister principal is itself the
// approved Open Team agent key. Only public Desk hooks are connected here.
import Array "mo:core/Array";
import Blob "mo:core/Blob";
import Char "mo:core/Char";
import Error "mo:core/Error";
import List "mo:core/List";
import Map "mo:core/Map";
import Nat "mo:core/Nat";
import Principal "mo:core/Principal";
import Queue "mo:core/Queue";
import Text "mo:core/Text";
import Time "mo:core/Time";

module {
  public type Person = { memberId : Text; name : Text; email : Text; active : Bool };
  public type Attachment = { id : Text; name : Text; mime : Text; chunks : Nat; size : Nat; sealed : Text };
  type Reaction = { emoji : Text; mine : Bool };
  public type Message = {
    id : Text; author : Text; authorName : Text; channelId : Text; replyTo : Text;
    text : Text; via : Text; kind : Nat; createdAt : Int; attachments : [Attachment];
    deleted : Bool; withheld : Bool; mirrorOf : ?{ replyId : Text; rootId : Text }; reactions : [Reaction]
  };
  public type Hooks = {
    ready : () -> Bool;
    root : <system>(Nat, Message, Person) -> ?Nat;
    linked : <system>Nat -> ();
    reply : <system>(Nat, Message, Person) -> ();
    reaction : <system>(Nat, Person, Text, Bool) -> ();
    image : (Nat, Person, Attachment, Blob) -> ();
    imageError : (Nat, Attachment, Text) -> ();
    followupEligible : (Nat, Nat) -> Bool
  };
  type Action = { ok : Bool; message : Text };
  type IdResult = { ok : Bool; message : Text; id : Text };
  type Channel = { id : Text; name : Text; kind : Text; visibility : Text; joined : Bool; archived : Bool; canPost : Bool };
  type Member = { memberId : Text; isAgent : Bool; isGuest : Bool; guestAsPartner : Bool };
  type Api = actor {
    register : shared ?Text -> async { status : Text; reason : ?Text };
    myAccess : shared query () -> async { memberId : ?Text };
    getChannel : shared query Text -> async ?Channel;
    joinChannel : shared Text -> async Action;
    channelMembersByIds : shared query (Text,[Text]) -> async { rows : [Member] };
    peopleByIds : shared query [Text] -> async { rows : [Person] };
    searchPeople : shared query { q : Text; limit : Nat } -> async { rows : [Person]; hasMore : Bool };
    listMessagesPage : shared query (Text,Text,Nat) -> async { rows : [Message]; older : Bool };
    listMessagesChanged : shared query (Text,Nat) -> async {seq : Nat; rows : [{id : Text;channelId : Text}]};
    listMessagesSince : shared query (Text,Text,Nat) -> async [Message];
    listThreadPage : shared query (Text,Nat,Nat) -> async { rows : [Message]; total : Nat };
    reactors : shared query (Text,Text) -> async [{ memberId : Text; name : Text; at : Int; former : Bool }];
    react : shared (Text,Text) -> async Action;
    postMessage : shared (Text,Text,Text,[Text],Text) -> async IdResult;
    fileChunk : shared query (Text,Nat) -> async ?Blob;
    uploadStart : shared (Text,Text,Text,Nat) -> async IdResult;
    uploadChunk : shared (Text,Nat,Blob) -> async Action;
    uploadFinish : shared Text -> async Action;
    uploadAbort : shared Text -> async Action
  };
  // The ordinary signed-in directory surface. Project only the identity fields
  // needed for a contractor decision; full names, email and HR data are unused.
  type DirectoryMember = { memberId : Text; active : ?Bool; kind : ?Text; erased : ?Bool };
  type DirectoryApi = actor {
    team_info : shared query () -> async { standard : Text; name : Text; version : Text; memberCount : Nat };
    team_my_member : shared query () -> async ?DirectoryMember;
    team_members_page : shared query (Nat,Nat) -> async { members : [DirectoryMember]; next : ?Nat; total : Nat }
  };
  // A new top-level stable value, separate from the previously shipped State.
  // Hints locate a page, never cache eligibility. Every use reads the row again.
  public type DirectoryState = {
    var provider : ?Principal;
    pages : Map.Map<Text,Nat>;
    scans : Map.Map<Text,Nat>
  };
  public func initDirectory() : DirectoryState = {
    var provider = null; pages = Map.empty(); scans = Map.empty()
  };
  public func directory(d : DirectoryState) : ?Principal = d.provider;
  func activeKind(member : DirectoryMember, kind : Text) : Bool =
    member.active == ?true and member.erased != ?true and member.kind == ?kind;
  func assertDirectory(d : DirectoryApi, me : Text) : async* () {
    let info = await (with timeout = 30) d.team_info();
    if (info.standard != "team-directory" or info.name != "Open Team" or info.version == "" or info.memberCount == 0)
      throw Error.reject("The selected canister does not report an Open Team directory");
    let bot = (await (with timeout = 30) d.team_my_member()) ?? (throw Error.reject("Open Team does not recognize the Desk canister as its agent"));
    if (bot.memberId != me or not activeKind(bot,"agent"))
      throw Error.reject("Open Team and the bound Open Messaging workspace must recognize the same active Desk agent")
  };
  public func setDirectory(s : State, d : DirectoryState, provider : ?Principal, authorized : () -> Bool) : async* { #ok; #err : Text } {
    if (not authorized()) return #err("Authorization changed");
    switch provider {
      case null {};
      case (?id) {
        if (s.backend == "" or s.memberId == "") return #err("Bind the Open Messaging agent and channel first");
        if (Principal.isAnonymous(id) or Principal.toText(id) == "aaaaa-aa" or Principal.toText(id) == s.backend)
          return #err("Enter the Open Team directory backend principal");
        let api : Api = actor(s.backend);
        let dir : DirectoryApi = actor(Principal.toText(id));
        try {
          let me = (await (with timeout = 30) api.myAccess()).memberId;
          if (me != ?s.memberId) return #err("The bound Open Messaging agent is unavailable");
          await* assertDirectory(dir,s.memberId)
        } catch e { return #err(Error.message(e)) }
      }
    };
    if (not authorized()) return #err("Authorization changed");
    if (provider != d.provider) { d.pages.clear(); d.scans.clear(); d.provider := provider };
    #ok
  };
  let DIRECTORY_PAGE : Nat = 128;
  // A large roster advances across polls. A stored offset is only a hint:
  // changes in row order cannot turn a different member into this author.
  func contractor(d : DirectoryState, me : Text, id : Text) : async* Bool {
    let provider = d.provider ?? (return false);
    let api : DirectoryApi = actor(Principal.toText(provider));
    await* assertDirectory(api,me);
    let hint = d.pages.get(id);
    var cursor = hint ?? (d.scans.get(id) ?? 0);
    var remaining = 4;
    while (remaining > 0) {
      let page = await (with timeout = 30) api.team_members_page(cursor,DIRECTORY_PAGE);
      if (d.provider != ?provider) throw Error.reject("The configured Open Team directory changed");
      if (page.total == 0 or page.members.size() > DIRECTORY_PAGE)
        throw Error.reject("Open Team returned an incomplete membership page");
      let next = Nat.min(cursor,page.total) + page.members.size();
      if (next > page.total or page.next != (if (next < page.total) ?next else null) or (page.next != null and page.members.size() == 0))
        throw Error.reject("Open Team returned a discontinuous membership page");
      switch (page.members.find(func row = row.memberId == id)) {
        case (?member) {
          d.pages.add(id,cursor); d.scans.remove(id);
          return activeKind(member,"contractor")
        };
        case null {}
      };
      if (hint == ?cursor and cursor != 0) {
        d.pages.remove(id); cursor := 0
      } else {
        switch (page.next) {
          case null { d.pages.remove(id); d.scans.remove(id); return false };
          case (?n) { cursor := n }
        }
      };
      d.scans.add(id,cursor); remaining -= 1
    };
    throw Error.reject("Open Team membership lookup continues on the next poll")
  };
  type Snap = { id : Text; name : Text; at : Int; emoji : Text };
  type Thread = { root : Text; var offset : Nat; var lastReply : Nat; var offsetId : Text; var reactions : [Snap]; var delivered : ?Nat; out : Queue.Queue<Job> };
  type Payload = { #post : Text; #followup : (Nat,Text); #react : (Text,Bool); #image : {name : Text; mime : Text; data : Blob} };
  type Job = {
    payload : Payload; id : Nat; var remoteFile : Text;
    var scan : ?Nat; var fullScan : Bool; var attempts : Nat; var retryAt : Int; var problem : Text
  };
  type Incoming = { ticket : Nat; who : Person; file : Attachment; var attempts : Nat; var retryAt : Int };
  public type Review = { ticket : Nat; job : Nat; root : Text; receipt : Text; detail : Text };
  public type State = {
    var backend : Text; var channel : Text; var channelName : Text; var typeId : Nat; var memberId : Text;
    var enabled : Bool; var cursor : Text; var huntBefore : Text; var hunting : Bool;
    var changeSeq : Nat; hot : Queue.Queue<Nat>; queued : Map.Map<Nat,Bool>; byRoot : Map.Map<Text,Nat>; threads : Map.Map<Nat,Thread>; tickets : List.List<Nat>; var turn : Nat;
    incoming : Queue.Queue<Incoming>; outgoing : Queue.Queue<Nat>; var nextJob : Nat; var jobs : Nat;
    reviews : Map.Map<Nat,Review>; var lastPollAt : Int; var lastError : Text
  };
  public type Status = { backend : Text; channel : Text; channelName : Text; typeId : Nat; memberId : Text;
    enabled : Bool; cursor : Text; linked : Nat; pending : Nat; lastPollAt : Int; lastError : Text };
  public func init() : State = {
    var backend = ""; var channel = ""; var channelName = ""; var typeId = 0; var memberId = "";
    var enabled = false; var cursor = ""; var hunting = false; var huntBefore = "";
    var changeSeq = 0; hot = Queue.empty(); queued = Map.empty(); byRoot = Map.empty(); threads = Map.empty(); tickets = List.empty(); var turn = 0;
    incoming = Queue.empty(); outgoing = Queue.empty(); var nextJob = 1; var jobs = 0;
    reviews = Map.empty(); var lastPollAt = 0; var lastError = ""
  };
  public func status(s : State) : Status = {
    backend = s.backend; channel = s.channel; channelName = s.channelName; typeId = s.typeId; memberId = s.memberId;
    enabled = s.enabled; cursor = s.cursor; linked = s.tickets.size(); pending = s.jobs + Queue.size(s.incoming);
    lastPollAt = s.lastPollAt; lastError = s.lastError
  };
  func usable(c : Channel, ch : Text) : Bool = c.id == ch and c.kind == "standard" and not c.archived;
  func isAgent(api : Api, ch : Text, id : Text) : async* Bool {
    let found = await (with timeout = 30) api.channelMembersByIds(ch,[id]);
    found.rows.find(func r = r.memberId == id and r.isAgent and not r.isGuest and not r.guestAsPartner) != null
  };
  public func configure(s : State, backend : Principal, channel : Text, typeId : Nat, authorized : () -> Bool) : async* {#ok;#err : Text} {
    if (not authorized()) return #err("Authorization changed");
    let target = Principal.toText(backend);
    if (Principal.isAnonymous(backend) or channel.size() == 0 or channel.size() > 100) return #err("Enter the Open Messaging backend and channel ID");
    if (s.backend != "" and (s.backend != target or s.channel != channel)) return #err("This intake already has a channel binding");
    let api : Api = actor(target);
    try {
      let registered = await (with timeout = 30) api.register(null);
      if (registered.status != "granted") return #err(registered.reason ?? "The Desk agent has no Open Messaging access");
      let me = (await (with timeout = 30) api.myAccess()).memberId ?? (return #err("The Desk principal needs its own Open Team agent"));
      var ch = (await (with timeout = 30) api.getChannel(channel)) ?? (return #err("Channel not visible to the Desk agent"));
      if (not usable(ch,channel)) return #err("Choose an active standard channel");
      if (not ch.joined) {
        if (not Text.startsWith(me,#text "A-")) return #err("The Desk principal must be registered as an Open Team agent");
        if (ch.visibility != "open") return #err("Add the Desk agent to the private channel first");
        if (not authorized()) return #err("Authorization changed");
        let joined = await (with timeout = 30) api.joinChannel(channel);
        if (not joined.ok) return #err(joined.message);
        ch := (await (with timeout = 30) api.getChannel(channel)) ?? (return #err("Channel unavailable after joining"))
      };
      if (not ch.joined or not ch.canPost or not usable(ch,channel)) return #err("Desk must be a member with posting permission");
      if (not (await* isAgent(api,channel,me))) return #err("The approved Open Team identity must be a non-guest agent");
      if (s.backend != "" and s.memberId != me) return #err("The bound agent identity changed");
      if (s.backend == "") {
        let page = await (with timeout = 30) api.listMessagesPage(channel,"",1);
        if (page.rows.size() > 1 or page.rows.find(func r = r.channelId != channel or r.replyTo != "" or seq(r.id) == 0) != null) return #err("Invalid cutover cursor from Open Messaging");
        if (not authorized()) return #err("Authorization changed");
        s.cursor := if (page.rows.size() == 0) "" else page.rows[0].id;
        s.hunting := s.cursor == "";
      };
      if (not authorized()) return #err("Authorization changed");
      s.backend := target; s.channel := channel; s.channelName := ch.name; s.typeId := typeId; s.memberId := me;
      s.enabled := true; s.lastError := ""; #ok
    } catch e { #err(Error.message(e)) }
  };
  public func review(s : State) : ?Review {
    switch (s.reviews.minEntry()) { case (?( _,item)) ?item; case null null }
  };
  // Admin confirms that the visible delivery receipt is absent. Only the exact
  // job that has completed a whole-thread lookup can be released for retry.
  public func retryUnconfirmed(s : State, ticket : Nat, job : Nat) : Bool {
    let item = s.reviews.get(job) ?? (return false);
    if (item.ticket != ticket) return false;
    let t = s.threads.get(ticket) ?? (return false);
    let j = Queue.peekFront(t.out) ?? (return false);
    if (j.id != job or j.scan == null) return false;
    j.scan := null; j.fullScan := false; j.retryAt := 0; j.attempts := 0; j.problem := "";
    s.reviews.remove(job);
    true
  };
  public func pause(s : State) { s.enabled := false };
  public func hasTicket(s : State, ticket : Nat) : Bool = s.threads.containsKey(ticket);
  public func activeTicket(s : State, ticket : Nat) : Bool = s.enabled and hasTicket(s,ticket);
  public func source(s : State, ticket : Nat) : ?{channel : Text; root : Text} {
    let t = s.threads.get(ticket) ?? (return null); ?{channel=s.channel;root=t.root}
  };
  public func followupDelivered(s : State, ticket : Nat, event : Nat) : Bool {
    let t = s.threads.get(ticket) ?? (return false); t.delivered == ?event
  };
  func enqueue(s : State, ticket : Nat, payload : Payload) {
    let t = s.threads.get(ticket) ?? (return);
    if (Queue.isEmpty(t.out)) Queue.pushBack(s.outgoing,ticket);
    Queue.pushBack(t.out,{payload; id=s.nextJob; var remoteFile=""; var scan : ?Nat = null; var fullScan = false; var attempts=0; var retryAt : Int = 0; var problem=""});
    s.nextJob += 1; s.jobs += 1
  };
  public func post(s : State, ticket : Nat, body : Text) { enqueue(s,ticket,#post(body)) };
  public func react(s : State, ticket : Nat, emoji : Text, add : Bool) { enqueue(s,ticket,#react(emoji,add)) };
  public func followup(s : State, ticket : Nat, event : Nat, body : Text) { enqueue(s,ticket,#followup(event,body)) };
  public func sendImage(s : State, ticket : Nat, name : Text, mime : Text, data : Blob) { enqueue(s,ticket,#image({name;mime;data})) };
  func seq(id : Text) : Nat {
    let n = Text.stripStart(id,#text "MSG-") ?? (return 0);
    Nat.fromText(n) ?? 0
  };
  func human(row : Message, s : State) : Bool {
    row.channelId == s.channel and row.kind == 9 and not row.deleted and not row.withheld and row.mirrorOf == null and row.via == "" and row.author != s.memberId and row.author != "" and (row.text != "" or row.attachments.size() > 0)
  };
  func person(api : Api, directoryState : DirectoryState, s : State, id : Text, name : Text) : async* ?Person {
    let unmapped = {memberId=id;name;email="";active=true};
    let members = await (with timeout = 30) api.channelMembersByIds(s.channel,[id]);
    let member = members.rows.find(func r = r.memberId == id) ?? (return null);
    if (member.isAgent or member.guestAsPartner) return null;
    if (member.isGuest) {
      if (not (await* contractor(directoryState,s.memberId,id))) return null;
      let current = await (with timeout = 30) api.channelMembersByIds(s.channel,[id]);
      if (current.rows.find(func r = r.memberId == id and r.isGuest and not r.isAgent and not r.guestAsPartner) == null) return null;
      return ?unmapped
    };
    let found = await (with timeout = 30) api.peopleByIds([id]);
    let p = found.rows.find(func p = p.memberId == id and p.active) ?? (return null);
    let email = Text.toLower(Text.trim(p.email,#char ' '));
    if (email == "" or not Text.contains(email,#char '@')) return ?unmapped;
    let candidates = await (with timeout = 30) api.searchPeople({q=email;limit=50});
    let exact = candidates.rows.filter(func q = Text.toLower(Text.trim(q.email,#char ' ')) == email);
    if (candidates.hasMore or exact.size() != 1 or exact[0].memberId != id or not exact[0].active) return ?unmapped;
    ?{p with email}
  };
  func imageMime(m : Text) : Bool = m == "image/png" or m == "image/jpeg" or m == "image/webp" or m == "image/gif";
  func queueFiles(s : State, h : Hooks, ticket : Nat, p : Person, row : Message) {
    for (f in row.attachments.vals()) {
      if (not imageMime(f.mime)) h.imageError(ticket,f,"Desk mirrors PNG, JPEG, WebP and GIF images")
      else {
        if (f.sealed != "" or f.size == 0 or f.size > 1_500_000 or f.chunks == 0 or f.chunks > 32) h.imageError(ticket,f,"Image is sealed, empty or exceeds the Desk attachment limit")
        else Queue.pushBack(s.incoming,{ticket;who=p;file=f;var attempts=0;var retryAt : Int = 0})
      }
    }
  };
  let PAGE : Nat = 8;
  // listMessagesSince falls back to its newest page for an unknown cursor.
  // Validate overlap. On retention/purge or an empty cutover, walk backward
  // one page per tick to find the first surviving row beyond the watermark.
  func roots(s : State, directoryState : DirectoryState, api : Api, h : Hooks) : async* () {
    var rows : [Message] = [];
    let floor = seq(s.cursor);
    if (s.hunting or s.cursor == "") {
      let page = await (with timeout = 30) api.listMessagesPage(s.channel,s.huntBefore,PAGE);
      if (not s.enabled or not h.ready() or page.rows.size()==0) return;
      if (page.older and seq(page.rows[0].id) > floor) { s.hunting := true; s.huntBefore := page.rows[0].id; return };
      rows := page.rows;
      if (seq(page.rows[page.rows.size()-1].id) <= floor) {
        rows := await (with timeout = 30) api.listMessagesSince(s.channel,page.rows[page.rows.size()-1].id,PAGE)
      };
      s.huntBefore := ""; s.hunting := false
    } else {
      rows := await (with timeout = 30) api.listMessagesSince(s.channel,s.cursor,PAGE);
      if (rows.size()==0) return;
      let prev = await (with timeout = 30) api.listMessagesPage(s.channel,rows[0].id,1);
      if (prev.rows.size()!=1 or prev.rows[0].id != s.cursor) { s.hunting := true; s.huntBefore := ""; return }
    };
    for (r in rows.vals()) {
      if (not s.enabled or not h.ready()) return;
      let n = seq(r.id);
      if (r.channelId != s.channel or r.replyTo != "" or n==0) throw Error.reject("Open Messaging returned an invalid channel cursor");
      if (n > seq(s.cursor)) {
        if (human(r,s) and not s.byRoot.containsKey(r.id)) {
          let p = await* person(api,directoryState,s,r.author,r.authorName);
          if (not s.enabled or not h.ready()) return;
          switch p { case null {}; case (?person) {
          let ticket = h.root<system>(s.typeId,r,person) ?? (throw Error.reject("Desk could not accept this request type; the channel cursor is parked"));
          let t : Thread = {root=r.id;var offset=1;var lastReply=0;var offsetId="";var reactions=[];var delivered=null;out=Queue.empty()};
          s.threads.add(ticket,t); s.byRoot.add(r.id,ticket); s.tickets.add(ticket);
          h.linked<system>(ticket); queueFiles(s,h,ticket,person,r)
          } }
        };
        s.cursor := r.id
      }
    }
  };
  func canonical(emoji : Text) : ?Text {
    switch emoji {
      case ("✅") ?"white_check_mark"; case ("↩️" or "↩") ?"leftwards_arrow_with_hook";
      case _ null
    }
  };
  func glyph(emoji : Text) : Text {
    switch emoji { case "eyes" "👀"; case "white_check_mark" "✅"; case "leftwards_arrow_with_hook" "↩️"; case other other }
  };
  func matches(a : Snap, b : Snap) : Bool = a.id == b.id and a.emoji == b.emoji;
  func reactions(s : State, directoryState : DirectoryState, api : Api, h : Hooks, ticket : Nat, t : Thread, root : Message) : async* () {
    let current = List.empty<Snap>();
    for (r in root.reactions.vals()) {
      switch (canonical(r.emoji)) {
        case null {};
        case (?emoji) {
          for (p in (await (with timeout = 30) api.reactors(root.id,r.emoji)).vals()) {
            if (p.memberId != s.memberId and not p.former)
              current.add({id=p.memberId;name=p.name;at=p.at;emoji})
          }
        }
      }
    };
    let next = List.toArray(current);
    var budget = PAGE;
    // Removals have no timestamp in Open Messaging. Compare complete snapshots;
    // for additions its member-level reactor timestamp preserves ordering.
    for (old in t.reactions.vals()) {
      if (next.find(func r = matches(r,old)) == null) {
        let p = await* person(api,directoryState,s,old.id,old.name);
        if (not s.enabled or not h.ready()) return;
        switch p { case (?actor_) h.reaction<system>(ticket,actor_,old.emoji,false); case null {} };
        t.reactions := t.reactions.filter(func r = not matches(r,old));
        budget -= 1; if (budget==0) return
      }
    };
    for (added in Array.sort<Snap>(next,func(a,b) = if(a.at < b.at) #less else if(a.at > b.at) #greater else Text.compare(a.id,b.id)).vals()) {
      if (t.reactions.find(func old = matches(old,added) and old.at==added.at)==null) {
        let p = await* person(api,directoryState,s,added.id,added.name);
        if (not s.enabled or not h.ready()) return;
        switch p { case (?actor_) h.reaction<system>(ticket,actor_,added.emoji,true); case null {} };
        t.reactions := t.reactions.filter(func r = not matches(r,added)).concat([added]);
        budget -= 1; if (budget==0) return
      }
    }
  };
  func thread(s : State, directoryState : DirectoryState, api : Api, h : Hooks, ticket : Nat, t : Thread) : async* () {
    let first = await (with timeout = 30) api.listThreadPage(t.root,0,1);
    if (first.rows.size()!=1 or first.rows[0].id!=t.root or first.rows[0].channelId!=s.channel or first.rows[0].withheld) return;
    if (not s.enabled or not h.ready()) return;
    let start = if (t.offset==1) 1 else Nat.sub(t.offset,1);
    let page = await (with timeout = 30) api.listThreadPage(t.root,start,PAGE+1);
    var pos = start;
    if (t.offset > 1 and (page.rows.size()==0 or page.rows[0].id!=t.offsetId)) {
      // Retention changed the offsets. Replay from the root; lastReply suppresses
      // every row already committed until the saved position is recovered.
      t.offset := 1
    } else {
      for (r in page.rows.vals()) {
        if (not s.enabled or not h.ready()) return;
        if (r.channelId!=s.channel or r.replyTo!=t.root or seq(r.id)==0) throw Error.reject("Unexpected message in the bound thread");
        if (seq(r.id) > t.lastReply) {
          if (human(r,s)) {
            let p = await* person(api,directoryState,s,r.author,r.authorName);
            if (not s.enabled or not h.ready()) return;
            switch p { case (?actor_) { h.reply<system>(ticket,r,actor_); queueFiles(s,h,ticket,actor_,r) }; case null {} }
          };
          t.lastReply := seq(r.id)
        };
        pos += 1; t.offset := pos; t.offsetId := r.id
      }
    };
    if (not first.rows[0].deleted) await* reactions(s,directoryState,api,h,ticket,t,first.rows[0])
  };
  let SECOND : Int = 1_000_000_000;
  func delay(attempt : Nat) : Int = if (attempt < 3) 10*SECOND else if (attempt < 8) 60*SECOND else 600*SECOND;
  func incoming(s : State, api : Api, h : Hooks) : async* () {
    let j = Queue.peekFront(s.incoming) ?? (return);
    if (Time.now() < j.retryAt) {
      ignore Queue.popFront(s.incoming); Queue.pushBack(s.incoming,j); return
    };
    let f = j.file;
    try {
      let chunks = List.empty<Nat8>();
      var i = 0;
      while (i < f.chunks) {
        let data = (await (with timeout = 30) api.fileChunk(f.id,i)) ?? (throw Error.reject("Image bytes are no longer readable"));
        if (not s.enabled or not h.ready()) return;
        if (chunks.size()+data.size() > f.size) throw Error.reject("Image exceeds declared size");
        chunks.addAll(data.vals()); i += 1
      };
      if (chunks.size()!=f.size) throw Error.reject("Image is incomplete");
      h.image(j.ticket,j.who,f,Array.toBlob(chunks.toArray()));
      ignore Queue.popFront(s.incoming)
    } catch e {
      ignore Queue.popFront(s.incoming);
      j.attempts += 1; s.lastError := Error.message(e);
      if (j.attempts >= 8 and h.ready()) h.imageError(j.ticket,f,s.lastError)
      else { j.retryAt := Time.now()+delay(j.attempts); Queue.pushBack(s.incoming,j) }
    }
  };
  func trimTo(s : Text, cap : Nat) : Text {
    if (s.size() <= cap) return s;
    let chars = s.toIter(); var out = ""; var n=0;
    for (ch in chars) { if(n==cap) return out; out #= Char.toText(ch); n+=1 }; out
  };
  func upload(s : State, api : Api, j : Job, name : Text, mime : Text, data : Blob) : async* () {
    if (j.remoteFile!="") return;
    if (not imageMime(mime) or data.size()==0 or data.size() > 1_500_000) throw Error.reject("Unsupported Desk image");
    let start = await (with timeout = 30) api.uploadStart(s.channel,name,mime,data.size());
    if (not start.ok or start.id=="") throw Error.reject(start.message);
    // An unfinished upload has no message. Restart a rejected/indeterminate
    // staging attempt; only a finished file ID can reach postMessage.
    try {
      let bytes = Blob.toArray(data); var pos=0; var index=0;
      while(pos < bytes.size()) {
        if (not s.enabled) throw Error.reject("Open Messaging intake paused");
        let end = Nat.min(pos+500_000,bytes.size());
        let result = await (with timeout = 30) api.uploadChunk(start.id,index,Array.toBlob(Array.sliceToArray<Nat8>(bytes,pos,end)));
        if (not result.ok) throw Error.reject(result.message);
        pos:=end; index+=1
      };
      let done = await (with timeout = 30) api.uploadFinish(start.id);
      if (not done.ok) throw Error.reject(done.message);
      j.remoteFile := start.id
    } catch e {
      try {ignore await (with timeout = 30) api.uploadAbort(start.id)} catch _ {};
      throw e
    }
  };
  func send(s : State, api : Api, h : Hooks, ticket : Nat, t : Thread, j : Job) : async* Bool {
    let live = await (with timeout = 30) api.listThreadPage(t.root,0,1);
    if (not s.enabled) return false;
    if (live.total==0 or live.rows.size()!=1 or live.rows[0].id!=t.root or live.rows[0].channelId!=s.channel or live.rows[0].withheld or live.rows[0].deleted) throw Error.reject("The original support thread is unavailable");
    let raw = switch (j.payload) {
      case (#react(emoji,add)) {
        let e = glyph(emoji);
        // react is a toggle. Read the agent's own current state before every
        // attempt, including attempts resumed after a canister upgrade.
        let mine = live.rows[0].reactions.find(func r = r.emoji==e and r.mine)!=null;
        if (mine==add) return true;
        let res=await (with timeout = 30) api.react(t.root,e);
        if (not res.ok) throw Error.reject(res.message);
        return true
      };
      case (#image(im)) { await* upload(s,api,j,im.name,im.mime,im.data); "Desk attachment: " # im.name };
      case (#post(body)) body;
      case (#followup(event,body)) {
        if (j.scan==null and not h.followupEligible(ticket,event)) return true; body
      }
    };
    // Native postMessage has no caller idempotency key. A visible stable
    // receipt plus the authenticated author identify precisely this send.
    let mark = "[Desk " # Nat.toText(ticket) # "/" # Nat.toText(j.id) # "]";
    let body = trimTo(raw,7_900) # "\n\n" # mark;
    var accepted = false;
    switch (j.scan) {
      case (?offset) {
        let p = await (with timeout = 30) api.listThreadPage(t.root,offset,40);
        if (offset == 0) j.fullScan := true;
        for(r in p.rows.vals()) {
          if (r.channelId==s.channel and r.replyTo==t.root and r.author==s.memberId and not r.deleted and not r.withheld and Text.endsWith(r.text,#text mark)) accepted:=true
        };
        if (not accepted) {
          let next = offset+p.rows.size();
          // An unknown outcome is NEVER a reason for a second write. Scan
          // in bounded pages, starting again when concurrent retention may
          // have moved the receipt. Other tickets continue to deliver.
          if (next >= p.total or p.rows.size()==0) {
            if (j.fullScan and p.total > 0) s.reviews.add(j.id,{ticket;job=j.id;root=t.root;receipt=mark;detail="Check the original thread for this delivery receipt before retrying"});
            j.fullScan := false; j.scan := ?0
          } else j.scan := ?next;
          throw Error.reject("Awaiting confirmation of delivery " # mark)
        }
      };
      case null {
        if (not s.enabled or not h.ready()) return false;
        if (switch(j.payload) {case (#followup(event,_)) not h.followupEligible(ticket,event);case _ false}) return true;
        j.scan:=?live.total;
        let r=await (with timeout = 30) api.postMessage(s.channel,body,t.root,[],j.remoteFile);
        if (not r.ok) { j.scan:=null; throw Error.reject(r.message) };
        accepted:=true
      }
    };
    if (accepted) {
      s.reviews.remove(j.id);
      switch(j.payload) {case (#followup(event,_)) t.delivered:=?event;case _ {}}
    };
    accepted
  };
  func outgoing(s : State, api : Api, h : Hooks) : async* () {
    let ticket = Queue.peekFront(s.outgoing) ?? (return);
    let t = s.threads.get(ticket) ?? (return);
    let j = Queue.peekFront(t.out) ?? (return);
    if (Time.now() >= j.retryAt) {
      try {
        if (await* send(s,api,h,ticket,t,j)) { ignore Queue.popFront(t.out); s.jobs-=1 }
      } catch e {
        j.attempts+=1; j.problem:=trimTo(Error.message(e),240); s.lastError:=j.problem;
        j.retryAt:=Time.now()+delay(j.attempts)
      }
    } else if (j.problem!="") s.lastError:=j.problem;
    ignore Queue.popFront(s.outgoing);
    if (not Queue.isEmpty(t.out)) Queue.pushBack(s.outgoing,ticket)
  };
  // The actor holds one transient in-flight guard for setup, tick and pause.
  // Cursors, pending writes and round-robin positions survive upgrades.
  public func tick(s : State, directoryState : DirectoryState, h : Hooks) : async* () {
    if (not s.enabled or not h.ready()) return;
    let api : Api = actor(s.backend);
    try {
      let me=(await (with timeout = 30) api.myAccess()).memberId;
      let ch=(await (with timeout = 30) api.getChannel(s.channel)) ?? (throw Error.reject("Open Messaging channel is no longer visible"));
      if (me!=?s.memberId or not usable(ch,s.channel) or not ch.joined or not ch.canPost or not (await* isAgent(api,s.channel,s.memberId))) throw Error.reject("Open Messaging agent access or channel membership has changed");
      if (not s.enabled or not h.ready()) return;
      s.lastPollAt:=Time.now(); s.lastError:="";
      try { await* roots(s,directoryState,api,h) } catch e { s.lastError:=trimTo(Error.message(e),240) };
      // Every new reply and reaction stamps its root in the channel delta.
      // Retention or an upgrade may collapse that delta to the newest page;
      // the regular sweep below still visits every anchored ticket.
      try {
        let changes = await (with timeout = 30) api.listMessagesChanged(s.channel,s.changeSeq);
        for (r in changes.rows.vals()) {
          if (r.channelId == s.channel and Queue.size(s.hot) < 512) {
            switch (s.byRoot.get(r.id)) {
              case (?id) {
                if (not s.queued.containsKey(id)) {
                  s.queued.add(id,true); Queue.pushBack(s.hot,id)
                }
              };
              case null {}
            }
          }
        };
        s.changeSeq := changes.seq
      } catch _ {};
      let picked = List.empty<Nat>();
      var fast = 0;
      while (fast < 2 and not Queue.isEmpty(s.hot)) {
        switch (Queue.popFront(s.hot)) {
          case (?ticket) { s.queued.remove(ticket); picked.add(ticket) };
          case null {}
        };
        fast += 1
      };
      let count = s.tickets.size();
      var sweep = 0;
      while (sweep < Nat.min(count,4) and picked.size() < 4) {
        let ticket = s.tickets.at(s.turn % count);
        s.turn := (s.turn + 1) % count;
        if (not picked.toArray().any(func id = id == ticket)) picked.add(ticket);
        sweep += 1
      };
      for (ticket in picked.values()) {
        if (not s.enabled or not h.ready()) return;
        switch (s.threads.get(ticket)) {
          case (?t) { try { await* thread(s,directoryState,api,h,ticket,t) } catch e { s.lastError := trimTo(Error.message(e),240) } };
          case null {}
        }
      };
      if (s.enabled and h.ready()) await* incoming(s,api,h);
      if (s.enabled and h.ready()) await* outgoing(s,api,h)
    } catch e { s.lastError:=trimTo(Error.message(e),240) }
  }
}
