// Synthetic OpenMessaging member API. Only the local controller seeds chat data.
import Array "mo:core/Array";
import Error "mo:core/Error";
import Int "mo:core/Int";
import Map "mo:core/Map";
import Iter "mo:core/Iter";
import Nat "mo:core/Nat";
import Principal "mo:core/Principal";
import Text "mo:core/Text";
import Time "mo:core/Time";

persistent actor {
  type Person = { memberId : Text; name : Text; email : Text; active : Bool };
  type Subject = { memberId : Text; kind : ?Text; active : ?Bool; erased : ?Bool };
  type DirectoryMember = Subject and { email : Text };
  type Membership = { memberId : Text; isGuest : Bool; isAgent : Bool; guestAsPartner : Bool };
  type Attachment = { id : Text; name : Text; mime : Text; size : Nat; chunks : Nat; sealed : Text };
  type Reaction = { emoji : Text; mine : Bool; count : Nat; who : [Text] };
  type Mirror = { rootId : Text; replyId : Text };
  type Message = {
    id : Text; author : Text; authorName : Text; channelId : Text; replyTo : Text; text : Text;
    kind : Nat; via : Text; createdAt : Int; deleted : Bool; withheld : Bool;
    mirrorOf : ?Mirror; attachments : [Attachment]; reactions : [Reaction]
  };
  type Action = { ok : Bool; message : Text };
  type Posted = { ok : Bool; message : Text; id : Text };
  type Reactor = { memberId : Text; name : Text; former : Bool; me : Bool; at : Int };

  let channel = "CH-17";
  let bot = "A-bot";
  var botPrincipal : ?Principal = null;
  var joined = false;
  var rejectPosts = false;
  var lostResponse = "";
  var throttleOnce = "";
  let people = Map.empty<Text, Person>();
  let memberships = Map.empty<Text, Membership>();
  var directoryRows : [Subject] = [];
  var directorySelf = "";
  var directoryAvailable = true;
  var directorySeq = 1;
  var agentCanWrite = true;
  let directoryEmails = Map.empty<Text,Text>();
  let dmPeers = Map.empty<Text,Text>();
  var redirectDmToSupport = false;
  var rows : [Message] = [];
  var changeSeq = 0;
  let lastChange = Map.empty<Text,Nat>();
  func changed(root : Text) { changeSeq += 1; lastChange.add(root,changeSeq) };
  let marks = Map.empty<Text, [Reactor]>();
  let files = Map.empty<Text, Attachment>();
  let chunks = Map.empty<(Text, Nat), Blob>();
  var nextFile = 0;

  func compareChunk(a : (Text, Nat), b : (Text, Nat)) : { #less; #equal; #greater } {
    switch (Text.compare(a.0,b.0)) { case (#equal) Nat.compare(a.1,b.1); case other other }
  };
  func canRead(caller : Principal) : Bool { botPrincipal == ?caller and joined };
  func readers<T>(all : [T], start : Nat, limit : Nat) : [T] {
    if (start >= all.size()) return [];
    Array.sliceToArray(all, start, Nat.min(all.size(), start + limit))
  };
  func appendMessage(room : Text, author : Text, body : Text, parent : Text, kind : Nat, via : Text, file : Text) : Text {
    let id = "MSG-" # Nat.toText(rows.size() + 1);
    let row : Message = {
      id; author; authorName = author; channelId = room; replyTo = parent; text = body;
      kind; via; createdAt = Time.now(); deleted = false; withheld = false; mirrorOf = null;
      attachments = switch (files.get(file)) { case (?f) [f]; case null [] }; reactions = [];
    };
    rows := Array.concat(rows,[row]); changed(if (parent == "") id else parent); id
  };
  func setMark(id : Text, emoji : Text, who : Text, on : Bool) {
    let key = id # "/" # emoji;
    let others = switch (marks.get(key)) { case null []; case (?rs) rs.filter(func(r) { r.memberId != who }) };
    let record : Reactor = { memberId = who; name = who; former = false; me = who == bot; at = Time.now() };
    let rs = if (on) Array.concat(others,[record]) else others;
    marks.add(key, rs); changed(id);
    rows := rows.map<Message,Message>(func(r) {
      if (r.id != id) return r;
      let prev = r.reactions.filter(func(m) { m.emoji != emoji });
      let next : Reaction = { emoji; count = rs.size(); mine = rs.any(func(x) { x.me }); who = rs.map<Reactor,Text>(func(x) { x.memberId }) };
      { r with reactions = if (rs.size() == 0) prev else Array.concat(prev,[next]) }
    })
  };

  public shared ({ caller }) func allowDesk(p : Principal) : async () {
    assert Principal.isController(caller);
    botPrincipal := ?p; memberships.add(bot, {memberId = bot; isAgent = true; isGuest = false; guestAsPartner = false});
  };
  public shared ({ caller }) func seedPerson(p : Person, guest : Bool) : async () {
    assert Principal.isController(caller); people.add(p.memberId,p);
    memberships.add(p.memberId, {memberId = p.memberId; isAgent = false; isGuest = guest; guestAsPartner = false})
  };
  public shared ({ caller }) func seedEnrollment(row : Membership, enrolled : Bool) : async () {
    assert Principal.isController(caller);
    if (enrolled) memberships.add(row.memberId,row) else memberships.remove(row.memberId)
  };
  public shared ({ caller }) func seedDirectory(self : Text, subjects : [Subject], available : Bool) : async () {
    assert Principal.isController(caller);
    directorySelf := self;
    directoryRows := subjects;
    directoryAvailable := available;
    directorySeq += 1
  };
  public shared ({ caller }) func seedDirectoryEmail(memberId : Text, email : Text) : async () {
    assert Principal.isController(caller);
    directoryEmails.add(memberId,email);
    directorySeq += 1
  };
  public shared ({ caller }) func setAgentWrite(on : Bool) : async () {
    assert Principal.isController(caller);
    agentCanWrite := on
  };
  public shared query ({caller}) func team_signin_bindings() : async [{
    memberId : Text; kind : Text; principal : Text; expiresAtNs : Nat; scopes : ?[{appId : Text; access : Text}]
  }] {
    if (?caller != botPrincipal) return [];
    [{ memberId = directorySelf; kind = "agent"; principal = Principal.toText(caller);
       expiresAtNs = Int.abs(Time.now()) + 3_600_000_000_000;
       scopes = ?[{ appId = "open-messaging"; access = if (agentCanWrite) "write" else "read" }] }]
  };
  public query func team_info() : async { name : Text; standard : Text; version : Text; memberCount : Nat; changeSeq : ?Nat } {
    { name = "Open Team"; standard = "team-directory"; version = "2.57"; memberCount = directoryRows.size(); changeSeq = ?directorySeq }
  };
  public shared query ({ caller }) func team_my_member() : async ?Subject {
    if (?caller != botPrincipal) return null;
    ?{memberId = directorySelf; kind = ?"agent"; active = ?true; erased = ?false}
  };
  public shared query ({ caller }) func team_members_page(offset : Nat, limit : Nat) : async { members : [DirectoryMember]; next : ?Nat; total : Nat } {
    assert ?caller == botPrincipal and directoryAvailable;
    let members = readers(directoryRows,offset,limit).map<Subject,DirectoryMember>(func r {
      { r with email = switch (directoryEmails.get(r.memberId)) { case (?email) email; case null "" } }
    });
    let stop = offset + members.size();
    { members; next = if (stop < directoryRows.size()) ?stop else null; total = directoryRows.size() }
  };
  public shared ({ caller }) func seedMessage(author : Text, body : Text, parent : Text, via : Text) : async Text {
    assert Principal.isController(caller); appendMessage(channel,author, body, parent, 9, via, "")
  };
  public shared ({ caller }) func seedImage(author : Text, parent : Text, name : Text, data : Blob) : async Text {
    assert Principal.isController(caller);
    nextFile += 1;
    let id = "FILE-" # Nat.toText(nextFile);
    files.add(id,{ id; name; mime = "image/png"; sealed = ""; size = data.size(); chunks = 1 });
    Map.add(chunks,compareChunk,(id,0),data);
    appendMessage(channel,author,"",parent,9,"",id)
  };
  public shared ({ caller }) func seedReaction(id : Text, emoji : Text, who : Text, on : Bool) : async () {
    assert Principal.isController(caller); setMark(id, emoji, who, on)
  };
  public shared ({ caller }) func loseNextPostResponse(when : Text) : async () {
    assert Principal.isController(caller); assert when == "before" or when == "after";
    lostResponse := when
  };
  public shared ({ caller }) func setRejectPosts(on : Bool) : async () {
    assert Principal.isController(caller); rejectPosts := on
  };
  public shared ({caller}) func rateLimitNext(method : Text) : async () {
    assert Principal.isController(caller) and (method == "openDm" or method == "postMessage");
    throttleOnce := method
  };
  public shared query ({ caller }) func transcript() : async [Message] { assert Principal.isController(caller); rows };

  public shared ({ caller }) func register(_email : ?Text) : async { status : Text; reason : ?Text } {
    { status = if (?caller == botPrincipal) "granted" else "denied"; reason = null }
  };
  public shared query ({ caller }) func myAccess() : async { memberId : ?Text; role : Text } {
    { memberId = if (?caller == botPrincipal) ?bot else null; role = if (?caller == botPrincipal) "member" else "guest" }
  };
  public shared ({ caller }) func spoofDmWithSupportChannel(on : Bool) : async () {
    assert Principal.isController(caller);
    redirectDmToSupport := on
  };
  public shared ({ caller }) func openDm(memberId : Text) : async Posted {
    let person = people.get(memberId) ?? (return { ok = false; message = "Unknown member"; id = "" });
    if (not canRead(caller) or not person.active) return { ok = false; message = "Unavailable"; id = "" };
    if (throttleOnce == "openDm") {
      throttleOnce := "";
      return { ok = false; message = "Slow down — too many channels/DMs at once"; id = "" }
    };
    if (redirectDmToSupport) return { ok = true; message = ""; id = channel };
    let id = "DM-" # memberId;
    dmPeers.add(id,memberId);
    { ok = true; message = ""; id }
  };
  public shared query ({ caller }) func getChannel(id : Text) : async ?{ id : Text; name : Text; kind : Text; visibility : Text; joined : Bool; archived : Bool; canPost : Bool; e2e : Bool; dmPeerId : Text; memberCount : Nat } {
    if (?caller != botPrincipal) return null;
    if (id == channel) return ?{ id; name = "help-it"; kind = "standard"; visibility = "open"; joined; archived = false; canPost = joined; e2e = false; dmPeerId = ""; memberCount = memberships.size() };
    let peer = dmPeers.get(id) ?? (return null);
    ?{ id; name = ""; kind = "dm"; visibility = "private"; joined = true; archived = false; canPost = true; e2e = false; dmPeerId = peer; memberCount = 2 }
  };
  public shared ({ caller }) func joinChannel(id : Text) : async Action {
    let ok = ?caller == botPrincipal and id == channel; if (ok) joined := true; { ok; message = "" }
  };
  public shared query ({ caller }) func peopleByIds(ids : [Text]) : async { rows : [Person] } {
    { rows = if (canRead(caller)) ids.filterMap<Text,Person>(func(id) { people.get(id) }) else [] }
  };
  public shared query ({ caller }) func searchPeople(args : { q : Text; limit : Nat }) : async { rows : [Person]; hasMore : Bool } {
    if (not canRead(caller)) return { rows = []; hasMore = false };
    let all = people.values().toArray().filter(func(p) { Text.contains(p.email, #text(args.q)) or Text.contains(p.name, #text(args.q)) });
    { rows = readers(all, 0, args.limit); hasMore = all.size() > args.limit }
  };
  public shared query ({ caller }) func channelMembersByIds(id : Text, ids : [Text]) : async { rows : [Membership] } {
    { rows = if (canRead(caller) and id == channel) ids.filterMap<Text,Membership>(func(mid) { memberships.get(mid) }) else [] }
  };
  public shared query ({ caller }) func listMessagesPage(id : Text, before : Text, limit : Nat) : async { rows : [Message]; older : Bool } {
    if (not canRead(caller) or (id != channel and not dmPeers.containsKey(id))) return { rows = []; older = false };
    let roots = rows.filter(func(m) { m.channelId == id and m.replyTo == "" });
    let stop = switch (roots.findIndex(func(m) { m.id == before })) { case (?i) i; case null roots.size() };
    let start = Nat.sub(stop, Nat.min(stop,limit));
    { rows = readers(roots, start, Nat.sub(stop,start)); older = start > 0 }
  };
  public shared query ({ caller }) func listMessagesChanged(id : Text, after : Nat) : async { rows : [Message]; seq : Nat; full : Bool; older : Bool } {
    if (not canRead(caller) or id != channel) return {rows=[];seq=0;full=true;older=false};
    let visible = rows.filter(func(m) {
      switch (lastChange.get(m.id)) {case (?seq) m.channelId == id and m.replyTo == "" and seq > after;case null false}
    });
    {rows=visible;seq=changeSeq;full=after == 0;older=false}
  };
  public shared query ({ caller }) func listMessagesSince(id : Text, after : Text, limit : Nat) : async [Message] {
    if (not canRead(caller) or id != channel) return [];
    let roots = rows.filter(func(m) { m.channelId == id and m.replyTo == "" });
    let start = switch (roots.findIndex(func(m) { m.id == after })) { case (?i) i + 1; case null Nat.sub(roots.size(), Nat.min(roots.size(), limit)) };
    readers(roots, start, limit)
  };
  public shared query ({ caller }) func listThreadPage(root : Text, offset : Nat, limit : Nat) : async { rows : [Message]; total : Nat } {
    if (not canRead(caller)) return { rows = []; total = 0 };
    let thread = rows.filter(func(m) { m.id == root or m.replyTo == root });
    { rows = readers(thread,offset,limit); total = thread.size() }
  };
  public shared query ({ caller }) func reactors(id : Text, emoji : Text) : async [Reactor] {
    if (not canRead(caller)) return [];
    switch (marks.get(id # "/" # emoji)) { case (?r) r; case null [] }
  };
  public shared ({ caller }) func react(id : Text, emoji : Text) : async Action {
    assert canRead(caller);
    let on = switch (marks.get(id # "/" # emoji)) { case null true; case (?rs) not rs.any(func(r) { r.me }) };
    setMark(id,emoji,bot,on); { ok = true; message = "" }
  };
  public shared ({ caller }) func postMessage(id : Text, body : Text, root : Text, _mentions : [Text], file : Text) : async Posted {
    if (not canRead(caller) or (id != channel and not dmPeers.containsKey(id)) or rejectPosts) return { ok = false; message = "Posting unavailable"; id = "" };
    if (throttleOnce == "postMessage") {
      throttleOnce := "";
      return { ok = false; message = "Slow down — you're sending messages too fast"; id = "" }
    };
    let failure = lostResponse;
    lostResponse := "";
    if (failure == "before") {
      await async {};
      throw Error.reject("Indeterminate native post before delivery")
    };
    let result = appendMessage(id,bot,body,root,9,"",file);
    if (failure == "after") {
      await async {};
      throw Error.reject("Indeterminate native post after delivery")
    };
    { ok = true; message = ""; id = result }
  };
  public shared ({ caller }) func uploadStart(id : Text, name : Text, mime : Text, size : Nat) : async Posted {
    assert canRead(caller) and id == channel; nextFile += 1;
    let file = "FILE-" # Nat.toText(nextFile);
    files.add(file,{id = file; name; mime; size; chunks = 0; sealed = ""});
    { ok = true; message = ""; id = file }
  };
  public shared ({ caller }) func uploadChunk(id : Text, index : Nat, data : Blob) : async Action {
    assert canRead(caller); let ?f = files.get(id) else return {ok=false;message="Unknown file"};
    Map.add(chunks,compareChunk,(id,index),data);files.add(id,{f with chunks = Nat.max(f.chunks,index + 1)});
    { ok = true; message = "" }
  };
  public shared ({ caller }) func uploadAbort(id : Text) : async Action {
    assert canRead(caller); files.remove(id); { ok = true; message = "" }
  };
  public shared ({ caller }) func uploadFinish(id : Text) : async Action {
    { ok = canRead(caller) and files.containsKey(id); message = "" }
  };
  public shared query ({ caller }) func fileChunk(id : Text, index : Nat) : async ?Blob {
    if (canRead(caller)) Map.get(chunks,compareChunk,(id,index)) else null
  };
}
