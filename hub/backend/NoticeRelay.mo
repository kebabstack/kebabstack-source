// Stable delivery receipts live beside the existing Hub inbox. Only pending jobs enter
// the due-time index. A handoff is recorded as unconfirmed before the external call.
import Int "mo:core/Int";
import Map "mo:core/Map";
import Nat "mo:core/Nat";
import Order "mo:core/Order";
import Text "mo:core/Text";

module {
  public type Target = { id : Nat; canisterId : Principal };
  public type Envelope = { email : Text; fromApp : Text; title : Text; url : Text; at : Int };
  // Delivery work carries content only up to the handoff. A confirmation job
  // can only ask the original Desk about this Hub notification ID.
  public type Job = { pid : Text; source : ?Target; revision : Nat; attempts : Nat; due : Int; envelope : ?Envelope };
  public type Receipt = { status : Text; detail : Text };
  public type Row = { pid : Text; receipt : Receipt; job : ?Job };
  public type State = {
    rows : Map.Map<Nat, Row>;
    due : Map.Map<(Int, Nat), Bool>;
    evicted : Map.Map<(Int, Nat), Bool>;
    byKey : Map.Map<Text, Nat>;
    counts : Map.Map<Text, Nat>;
    optOut : Map.Map<Text, Bool>;
  };
  public func empty() : State = { rows = Map.empty(); due = Map.empty(); evicted = Map.empty(); byKey = Map.empty(); counts = Map.empty(); optOut = Map.empty() };
  func byDue(a : (Int, Nat), b : (Int, Nat)) : Order.Order {
    let time = Int.compare(a.0, b.0);
    if (time == #equal) Nat.compare(a.1, b.1) else time
  };
  public func count(s : State, status : Text) : Nat = Map.get(s.counts, Text.compare, status) ?? 0;
  public func remove(s : State, id : Nat) {
    let previous = Map.get(s.rows, Nat.compare, id) ?? (return);
    let status = previous.receipt.status;
    let n = count(s, status);
    if (n > 0) Map.add(s.counts, Text.compare, status, Nat.sub(n,1));
    switch (previous.job) { case (?j) ignore Map.delete(s.due, byDue, (j.due,id)); case null {} };
    ignore Map.delete(s.rows, Nat.compare, id)
  };
  public func record(s : State, id : Nat, pid : Text, status : Text, detail : Text, job : ?Job) {
    remove(s, id);
    Map.add(s.rows, Nat.compare, id, { pid; receipt = { status; detail }; job });
    Map.add(s.counts, Text.compare, status, count(s, status) + 1);
    switch job { case (?j) Map.add(s.due, byDue, (j.due,id), true); case null {} }
  };
  // The bell holds 200 items per person. Its eviction policy must never erase
  // a pending delivery. Discard evicted receipts after the connector dedupe window.
  public func trimBell(s : State, id : Nat, discardAt : Int) {
    if (Map.containsKey(s.rows,Nat.compare,id)) Map.add(s.evicted,byDue,(discardAt,id),true)
  };
  public func pruneEvicted(s : State, now : Int) {
    var count = 0;
    while (count < 512) {
      let ((due,id),_) = Map.minEntry(s.evicted) ?? (return);
      if (due > now) return;
      ignore Map.delete(s.evicted,byDue,(due,id));
      remove(s,id);
      count += 1
    }
  };
  public func next(s : State, now : Int) : ?(Nat,Job) {
    let ((due,id),_) = Map.minEntry(s.due) ?? (return null);
    if (due > now) return null;
    let row = Map.get(s.rows, Nat.compare, id) ?? (return null);
    let job = row.job ?? (return null);
    ?(id,job)
  };
}
