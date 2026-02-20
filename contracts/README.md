# StudyStake Contracts

This repo’s app currently “stakes” by sending a payment to a fixed address. The contract in `contracts/pyteal/` replaces that with a **real on-chain escrow** using the **Algorand application account**.

## Contract: `study_session_escrow`

**File**: `contracts/pyteal/study_session_escrow.py`  
**Type**: Stateful application (AVM v8)  
**Asset**: ALGO (microAlgos in state)

### High-level behavior

- **Participants opt-in** to the app (local state initialized).
- **Stake** is an atomic group of 2 transactions:
  - `Gtxn[0]`: Payment of exactly `stake_amt` from participant → app address
  - `Gtxn[1]`: App call with arg `"stake"` from the same participant
- After the session ends (`round >= end_round`), **admin** sets each participant’s status:
  - attended (1) or missed (2)
- **Admin finalizes once**, computing:
  - `share = forfeited / total_attended` (integer division)
  - `remainder = forfeited - share * total_attended`
- **Participants claim individually** (no loops):
  - attended gets `stake_amt + share`
  - missed gets `0`
- **Host claims remainder once**.

This claim-based design avoids iterating over participants on-chain and works safely “in real time” (anyone can claim as soon as statuses are set and finalized).

### Global state

- `admin` (bytes): admin address (oracle / session authority)
- `host` (bytes): host address (gets remainder)
- `stake_amt` (uint): required stake in microAlgos
- `end_round` (uint): session end round (admin actions only after this)
- `total_staked` (uint): total staked microAlgos
- `total_attended` (uint): count of attended participants
- `total_missed` (uint): count of missed participants
- `forfeited` (uint): pool of forfeited stakes (microAlgos)
- `finalized` (uint): 0/1
- `share` (uint): microAlgos paid to each attended participant from forfeits
- `remainder` (uint): microAlgos host can claim once
- `rem_claimed` (uint): 0/1

### Local state (per participant)

- `staked` (uint): 0 or `stake_amt`
- `status` (uint): 0 unset, 1 attended, 2 missed
- `claimed` (uint): 0/1

### App call interface (NoOp)

All app calls must have `rekey_to = ZERO_ADDRESS`. The stake payment must also have `close_remainder_to = ZERO_ADDRESS` and `rekey_to = ZERO_ADDRESS`.

#### Create (app creation)

On **create** set 4 app args (bytes):

1. `admin` (address bytes)
2. `host` (address bytes)
3. `stake_amt` (uint64 bytes, microAlgos)
4. `end_round` (uint64 bytes)

#### Opt-in

Standard opt-in initializes local state.

#### Stake

Atomic group of 2:

1. Payment txn (index 0): sender=participant, receiver=app address, amount=`stake_amt`
2. App call (index 1): args = `["stake"]`

#### Set participant status (admin only)

App call:

- args: `["set_status", status_uint64]`
- accounts: `accounts[1]` must be the participant address
- `status_uint64`: 1 (attended) or 2 (missed)
- only allowed when `round >= end_round` and before finalize

#### Finalize (admin only)

App call:

- args: `["finalize"]`
- computes `share` and `remainder`, then sets `finalized=1`

#### Claim (participant)

App call:

- args: `["claim"]`
- requires finalized, status set, and not claimed

#### Host claim remainder (host)

App call:

- args: `["host_claim"]`
- host only, finalized only, once

### Compile to TEAL

From repo root:

```bash
python -m pip install -r contracts/pyteal/requirements.txt
python contracts/pyteal/study_session_escrow.py
```

Artifacts are written to `contracts/artifacts/`:

- `study_session_escrow_approval.teal`
- `study_session_escrow_clear.teal`

