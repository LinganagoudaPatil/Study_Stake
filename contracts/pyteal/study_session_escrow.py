from pyteal import *


def approval_program() -> Expr:
    """
    StudyStake session escrow (ALGO) with claim-based distribution.

    Flow (bounded participants, no loops):
    - Participants opt-in
    - Stake: atomic group [0]=Payment to app, [1]=AppCall("stake")
    - After end_round, admin marks each participant attended/missed
    - Admin finalizes once: computes per-attendee share + host remainder
    - Participants claim: attended gets stake + share; missed gets 0
    - Host claims remainder once
    """

    # Global keys
    G_ADMIN = Bytes("admin")  # bytes (address)
    G_HOST = Bytes("host")  # bytes (address)
    G_STAKE_AMT = Bytes("stake_amt")  # uint64 (microalgos)
    G_END_ROUND = Bytes("end_round")  # uint64

    G_TOTAL_STAKED = Bytes("total_staked")  # uint64
    G_TOTAL_ATTENDED = Bytes("total_attended")  # uint64 (count)
    G_TOTAL_MISSED = Bytes("total_missed")  # uint64 (count)
    G_FORFEITED = Bytes("forfeited")  # uint64 (microalgos)

    G_FINALIZED = Bytes("finalized")  # uint64 (0/1)
    G_SHARE = Bytes("share")  # uint64 (microalgos per attended participant)
    G_REMAINDER = Bytes("remainder")  # uint64 (microalgos)
    G_REMAINDER_CLAIMED = Bytes("rem_claimed")  # uint64 (0/1)

    # Local keys
    L_STAKED = Bytes("staked")  # uint64 (microalgos staked; 0 or stake_amt)
    L_STATUS = Bytes("status")  # uint64 (0 unset, 1 attended, 2 missed)
    L_CLAIMED = Bytes("claimed")  # uint64 (0/1)

    STATUS_ATTENDED = Int(1)
    STATUS_MISSED = Int(2)

    app_addr = Global.current_application_address()
    zero_addr = Global.zero_address()

    def assert_no_rekey(txn: Expr) -> Expr:
        return Assert(txn.rekey_to() == zero_addr)

    def inner_pay(receiver: Expr, amount: Expr) -> Expr:
        return Seq(
            InnerTxnBuilder.Begin(),
            InnerTxnBuilder.SetFields(
                {
                    TxnField.type_enum: TxnType.Payment,
                    TxnField.receiver: receiver,
                    TxnField.amount: amount,
                    TxnField.fee: Int(0),
                }
            ),
            InnerTxnBuilder.Submit(),
        )

    on_create = Seq(
        Assert(Txn.application_args.length() == Int(4)),
        # args: admin, host, stake_amt_microalgos, end_round
        App.globalPut(G_ADMIN, Txn.application_args[0]),
        App.globalPut(G_HOST, Txn.application_args[1]),
        App.globalPut(G_STAKE_AMT, Btoi(Txn.application_args[2])),
        App.globalPut(G_END_ROUND, Btoi(Txn.application_args[3])),
        App.globalPut(G_TOTAL_STAKED, Int(0)),
        App.globalPut(G_TOTAL_ATTENDED, Int(0)),
        App.globalPut(G_TOTAL_MISSED, Int(0)),
        App.globalPut(G_FORFEITED, Int(0)),
        App.globalPut(G_FINALIZED, Int(0)),
        App.globalPut(G_SHARE, Int(0)),
        App.globalPut(G_REMAINDER, Int(0)),
        App.globalPut(G_REMAINDER_CLAIMED, Int(0)),
        assert_no_rekey(Txn),
        Approve(),
    )

    on_opt_in = Seq(
        assert_no_rekey(Txn),
        App.localPut(Txn.sender(), L_STAKED, Int(0)),
        App.localPut(Txn.sender(), L_STATUS, Int(0)),
        App.localPut(Txn.sender(), L_CLAIMED, Int(0)),
        Approve(),
    )

    # stake() expects atomic group:
    # - Gtxn[0] Payment: sender=Txn.sender, receiver=app_addr, amount=stake_amt
    # - Gtxn[1] AppCall: args[0]="stake"
    stake = Seq(
        Assert(Global.group_size() == Int(2)),
        Assert(Txn.group_index() == Int(1)),
        assert_no_rekey(Txn),
        Assert(Global.round() < App.globalGet(G_END_ROUND)),
        Assert(App.globalGet(G_FINALIZED) == Int(0)),
        Assert(App.localGet(Txn.sender(), L_STAKED) == Int(0)),
        Assert(App.localGet(Txn.sender(), L_CLAIMED) == Int(0)),
        Assert(Gtxn[0].type_enum() == TxnType.Payment),
        Assert(Gtxn[0].sender() == Txn.sender()),
        Assert(Gtxn[0].receiver() == app_addr),
        Assert(Gtxn[0].amount() == App.globalGet(G_STAKE_AMT)),
        Assert(Gtxn[0].close_remainder_to() == zero_addr),
        assert_no_rekey(Gtxn[0]),
        App.localPut(Txn.sender(), L_STAKED, App.globalGet(G_STAKE_AMT)),
        App.globalPut(
            G_TOTAL_STAKED, App.globalGet(G_TOTAL_STAKED) + App.globalGet(G_STAKE_AMT)
        ),
        Approve(),
    )

    # set_status(account, status) admin-only
    # args: "set_status", status_uint64 (1=attended,2=missed)
    participant = Txn.accounts[1]
    new_status = Btoi(Txn.application_args[1])
    set_status = Seq(
        Assert(Txn.application_args.length() == Int(2)),
        assert_no_rekey(Txn),
        Assert(Txn.sender() == App.globalGet(G_ADMIN)),
        Assert(Global.round() >= App.globalGet(G_END_ROUND)),
        Assert(App.globalGet(G_FINALIZED) == Int(0)),
        Assert(participant != zero_addr),
        Assert(App.optedIn(participant, Global.current_application_id())),
        Assert(App.localGet(participant, L_STAKED) == App.globalGet(G_STAKE_AMT)),
        Assert(App.localGet(participant, L_STATUS) == Int(0)),
        Assert(Or(new_status == STATUS_ATTENDED, new_status == STATUS_MISSED)),
        App.localPut(participant, L_STATUS, new_status),
        If(new_status == STATUS_ATTENDED).Then(
            App.globalPut(G_TOTAL_ATTENDED, App.globalGet(G_TOTAL_ATTENDED) + Int(1))
        ),
        If(new_status == STATUS_MISSED).Then(
            Seq(
                App.globalPut(G_TOTAL_MISSED, App.globalGet(G_TOTAL_MISSED) + Int(1)),
                App.globalPut(
                    G_FORFEITED,
                    App.globalGet(G_FORFEITED) + App.globalGet(G_STAKE_AMT),
                ),
            )
        ),
        Approve(),
    )

    # finalize() admin-only, computes share & remainder exactly once
    finalize_share = ScratchVar(TealType.uint64)
    finalize_remainder = ScratchVar(TealType.uint64)
    finalize = Seq(
        Assert(Txn.application_args.length() == Int(1)),
        assert_no_rekey(Txn),
        Assert(Txn.sender() == App.globalGet(G_ADMIN)),
        Assert(Global.round() >= App.globalGet(G_END_ROUND)),
        Assert(App.globalGet(G_FINALIZED) == Int(0)),
        If(App.globalGet(G_TOTAL_ATTENDED) > Int(0))
        .Then(
            Seq(
                finalize_share.store(
                    App.globalGet(G_FORFEITED) / App.globalGet(G_TOTAL_ATTENDED)
                ),
                finalize_remainder.store(
                    App.globalGet(G_FORFEITED)
                    - (finalize_share.load() * App.globalGet(G_TOTAL_ATTENDED))
                ),
            )
        )
        .Else(
            Seq(
                finalize_share.store(Int(0)),
                finalize_remainder.store(App.globalGet(G_FORFEITED)),
            )
        ),
        App.globalPut(G_SHARE, finalize_share.load()),
        App.globalPut(G_REMAINDER, finalize_remainder.load()),
        App.globalPut(G_FINALIZED, Int(1)),
        Approve(),
    )

    # claim() participant claims based on status
    payout = ScratchVar(TealType.uint64)
    claim = Seq(
        Assert(Txn.application_args.length() == Int(1)),
        assert_no_rekey(Txn),
        Assert(App.globalGet(G_FINALIZED) == Int(1)),
        Assert(App.localGet(Txn.sender(), L_CLAIMED) == Int(0)),
        Assert(App.localGet(Txn.sender(), L_STAKED) == App.globalGet(G_STAKE_AMT)),
        If(App.localGet(Txn.sender(), L_STATUS) == STATUS_ATTENDED)
        .Then(payout.store(App.globalGet(G_STAKE_AMT) + App.globalGet(G_SHARE)))
        .ElseIf(App.localGet(Txn.sender(), L_STATUS) == STATUS_MISSED)
        .Then(payout.store(Int(0)))
        .Else(Reject()),
        App.localPut(Txn.sender(), L_CLAIMED, Int(1)),
        If(payout.load() > Int(0)).Then(
            Seq(
                # Ensure spendable balance for payout
                Assert(Balance(app_addr) - MinBalance(app_addr) >= payout.load()),
                inner_pay(Txn.sender(), payout.load()),
            )
        ),
        Approve(),
    )

    # host_claim() host claims remainder once
    host_claim = Seq(
        Assert(Txn.application_args.length() == Int(1)),
        assert_no_rekey(Txn),
        Assert(App.globalGet(G_FINALIZED) == Int(1)),
        Assert(Txn.sender() == App.globalGet(G_HOST)),
        Assert(App.globalGet(G_REMAINDER_CLAIMED) == Int(0)),
        Assert(App.globalGet(G_REMAINDER) > Int(0)),
        App.globalPut(G_REMAINDER_CLAIMED, Int(1)),
        Assert(Balance(app_addr) - MinBalance(app_addr) >= App.globalGet(G_REMAINDER)),
        inner_pay(Txn.sender(), App.globalGet(G_REMAINDER)),
        Approve(),
    )

    on_close_out = Seq(
        assert_no_rekey(Txn),
        # Prevent closing out before claim if staked
        Assert(
            Or(
                App.localGet(Txn.sender(), L_STAKED) == Int(0),
                App.localGet(Txn.sender(), L_CLAIMED) == Int(1),
            )
        ),
        Approve(),
    )

    # Admin-only deletion after draining funds
    on_delete = Seq(
        assert_no_rekey(Txn),
        Assert(Txn.sender() == App.globalGet(G_ADMIN)),
        Assert(Balance(app_addr) == MinBalance(app_addr)),
        Approve(),
    )

    # Disallow update
    on_update = Seq(assert_no_rekey(Txn), Reject())

    handle_noop = Cond(
        [Txn.application_args[0] == Bytes("stake"), stake],
        [Txn.application_args[0] == Bytes("set_status"), set_status],
        [Txn.application_args[0] == Bytes("finalize"), finalize],
        [Txn.application_args[0] == Bytes("claim"), claim],
        [Txn.application_args[0] == Bytes("host_claim"), host_claim],
    )

    program = Cond(
        [Txn.application_id() == Int(0), on_create],
        [Txn.on_completion() == OnComplete.OptIn, on_opt_in],
        [Txn.on_completion() == OnComplete.CloseOut, on_close_out],
        [Txn.on_completion() == OnComplete.UpdateApplication, on_update],
        [Txn.on_completion() == OnComplete.DeleteApplication, on_delete],
        [Txn.on_completion() == OnComplete.NoOp, handle_noop],
    )

    return program


def clear_state_program() -> Expr:
    # Keep it strict: prevent clearing to avoid bypassing claim tracking.
    return Reject()


if __name__ == "__main__":
    import os

    artifacts_dir = os.path.join(os.path.dirname(__file__), "..", "artifacts")
    os.makedirs(artifacts_dir, exist_ok=True)

    approval_teal = compileTeal(approval_program(), mode=Mode.Application, version=8)
    clear_teal = compileTeal(clear_state_program(), mode=Mode.Application, version=8)

    with open(os.path.join(artifacts_dir, "study_session_escrow_approval.teal"), "w", encoding="utf-8") as f:
        f.write(approval_teal)
        f.write("\n")

    with open(os.path.join(artifacts_dir, "study_session_escrow_clear.teal"), "w", encoding="utf-8") as f:
        f.write(clear_teal)
        f.write("\n")

