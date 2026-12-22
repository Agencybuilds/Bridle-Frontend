# UI copy guide

Use this guide when adding or changing text that owners see in Bridle. The
dashboard helps people control an agent's spending, so copy must be plain,
specific, and honest about what has or has not happened.

## Write for the person making the decision

- Use familiar words and short sentences. Prefer “use” to “utilize” and
  “payment” to “transaction” when the owner does not need the technical term.
- Name the thing that happened: a payment was blocked, a limit changed, or a
  signature was declined. Avoid vague messages such as “Something went wrong”
  when the UI knows more.
- State the reason and the consequence. Say what the owner can do next only
  when the interface supports that action.
- Use “you” for the owner and “your agent” for the agent. Keep labels and
  buttons short; use nearby help text to explain them.
- Use the same term for the same concept throughout the UI. For example, use
  “daily cap” for the daily spending limit and “per-payment limit” for the
  maximum amount allowed in one payment.

## Be exact about money and safety

- Say whether an amount is a payment, a limit, an amount already spent, or an
  amount remaining. Include the relevant time period when one applies, such as
  “today” or “in one UTC day.”
- Show the token with every displayed amount. Use the existing money display
  component; never add a bare number or hand-format a money value in copy.
- Do not guess a token's value, decimal places, or currency conversion. If the
  token's decimals are not verified, explain that the amount is shown in raw
  units and what is needed before it can be edited.
- Explain the effect of changing a limit. Raising it allows more spending;
  lowering it can block payments that would otherwise be allowed.
- Keep authorization, signing, and settlement distinct. Do not say a payment
  was sent, completed, or settled when Bridle only authorized it or recorded
  the spend.
- Make the required confirmation clear. A proposed change is not saved until
  the owner signs it; do not imply that opening a shortcut or dialog changes
  policy.
- Never soften or hide a safety state. If Bridle cannot confirm a policy value
  or emergency-stop state, say it cannot confirm it rather than implying the
  state is safe or off.

## Before and after

These examples adapt wording already used in the UI. Preserve the underlying
meaning and state; use the rewrites as patterns, not as permission to promise
an action the product does not perform.

1. **Payment limit** — `src/lib/rejectionReasons.ts`

   Before: “This payment is larger than the per-transaction limit allows.”

   After: “This payment is above the per-payment limit.”

2. **Daily spending** — `src/lib/rejectionReasons.ts`

   Before: “This would put today's spending over the daily limit.”

   After: “This payment would put today's spending over the daily cap.”

3. **Emergency stop** — `src/lib/rejectionReasons.ts`

   Before: “The emergency stop is on, so no payments can go through right now.”

   After: “The emergency stop is on. Payments are blocked until you turn it off.”

4. **Could not check the policy** — `src/lib/rejectionReasons.ts`

   Before: “Something went wrong reaching the policy contract, so the payment was blocked to be safe.”

   After: “Bridle couldn't reach the policy contract, so it blocked this payment.”

5. **Setup introduction** — `src/components/onboarding/OnboardingWizard.tsx`

   Before: “A few values, then sign to put them on-chain. You can change any of these later from the Policy page.”

   After: “Set these values, then sign to save them on-chain. You can change them later on the Policy page.”

6. **Daily cap help** — `src/components/onboarding/OnboardingWizard.tsx`

   Before: “The most the agent can spend in a UTC day, across all destinations.”

   After: “The most your agent can spend across all destinations in one UTC day.”

7. **Per-payment help** — `src/components/onboarding/OnboardingWizard.tsx`

   Before: “The most the agent can spend in a single payment.”

   After: “The most your agent can spend in one payment.”

8. **Raising a limit** — `src/components/policy/AmountLimitCard.tsx`

   Before: “This raises the limit — the agent will be able to spend more than before.”

   After: “This raises the limit. Your agent will be able to spend more.”

9. **Lowering a limit** — `src/components/policy/AmountLimitCard.tsx`

   Before: “This lowers the limit — some payments the agent could make today may start being blocked.”

   After: “This lowers the limit. Payments your agent could make before may now be blocked.”

10. **Amount validation** — `src/components/policy/AmountLimitCard.tsx`

    Before: “Enter a positive number.”

    After: “Enter an amount greater than 0.” If the field is specific to one
    token, include its symbol (for example, “Enter an amount greater than 0 XLM.”).

11. **Shared spending limit** — `src/components/overview/AgentSpendCard.tsx`

    Before: “All agents share one daily cap of [amount].”

    After: “All agents share this daily cap: [amount].”

12. **Proposed policy change** — `src/components/policy/AmountLimitCard.tsx`

    Before: “The new value is filled in below; nothing changes until you sign.”

    After: “The amount below is a proposal. It won't take effect until you sign.”

13. **No limit change needed** — `src/components/policy/AmountLimitCard.tsx`

    Before: “The [limit] is already [amount], which is enough for that payment now. Nothing to change.”

    After: “Your current [limit] already covers this payment. No change is needed.”
