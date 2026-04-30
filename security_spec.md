# Security Specification - Xitiki

## Data Invariants
1. A user can only create or edit their own profile.
2. A XitikiGroup can only be created by an authenticated user (owner).
3. Only members of a group can view group details (except name/amount for discovery).
4. Contributions can only be recorded by the owner (admin) or verified by the system.
5. Payout order can only be modified while the group is in 'draft' status.
6. A member cannot be removed once the group is 'active'.

## The Dirty Dozen Payloads (Rejection Targets)
1. **Identity Spoofing**: User A trying to update User B's profile.
2. **Owner Hijack**: User A trying to change the `ownerId` of a group they didn't create.
3. **Draft Bypass**: Changing `payoutOrder` while group status is 'active'.
4. **Member Inflation**: A non-owner adding themselves to a group without an invite/approval.
5. **Unauthorized Withdrawal**: Trying to mark a payout as completed without being the group owner.
6. **Time Travel**: Creating a contribution with a timestamp in the future.
7. **Negative Money**: Recording a negative `contributionAmount`.
8. **Ghost Group**: Creating a group with a member count exceeding the limit (e.g., 100 people when Mozambican Xitiki is usually 5-12).
9. **Role Escalation**: A normal member trying to change the status of a group to 'completed'.
10. **Data Injection**: Massive strings (1MB+) in the group description.
11. **PII Leak**: Reading all users' emails without being their friend/group-mate.
12. **Secret Contribution**: User A trying to read User B's contribution history in a group they are not part of.

## Test Runner (Draft)
A `firestore.rules.test.ts` will verify these constraints.
