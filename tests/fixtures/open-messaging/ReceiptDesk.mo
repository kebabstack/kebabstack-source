// Simulate a Desk that records a handoff but loses the response to its Hub.
import Error "mo:core/Error";
import Map "mo:core/Map";
import Nat "mo:core/Nat";
import Principal "mo:core/Principal";

persistent actor {
  type Notice = { id : Nat; email : Text; title : Text; fromApp : Text; url : Text };
  type Receipt = { status : Text; detail : Text };
  var hub : ?Principal = null;
  var ready = false;
  let calls = Map.empty<Nat,Nat>();

  public shared ({caller}) func configure(id : Principal, available : Bool) : async () {
    assert Principal.isController(caller);
    hub := ?id;
    ready := available
  };
  public query func info() : async { hubId : Text; hubSet : Bool } {
    { hubId = switch hub { case (?id) id.toText(); case null "" }; hubSet = hub != null }
  };
  public query func hub_manifest() : async { name : Text; version : Text; description : Text; needs : [Text]; wants : [Text] } {
    { name = "desk"; version = "fixture"; description = ""; needs = []; wants = [] }
  };
  public shared ({caller}) func openMessagingNoticeReady() : async { ok : Bool; detail : Text } {
    assert ?caller == hub;
    { ok = ready; detail = if (ready) "" else "Directory unavailable." }
  };
  public shared ({caller}) func deliverOpenMessagingNotice(n : Notice) : async Receipt {
    assert ?caller == hub;
    calls.add(n.id,(calls.get(n.id) ?? 0) + 1);
    if (n.title == "Lost handoff reply") {
      await async {}; // commit the recorded write before losing the reply
      throw Error.reject("simulated after-write loss")
    };
    { status = "sent"; detail = "" }
  };
  public shared query ({caller}) func openMessagingNoticeStatus(id : Nat) : async ?Receipt {
    assert ?caller == hub;
    if (calls.containsKey(id)) ?{ status = "sent"; detail = "" } else null
  };
  public shared query ({caller}) func writes(id : Nat) : async Nat {
    assert Principal.isController(caller);
    calls.get(id) ?? 0
  }
}
