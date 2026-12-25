# Wallet and Freighter flow

When you change a policy setting, Bridle does not sign the change itself.
Bridle Backend prepares an unsigned transaction, Freighter asks you to
approve its signature, and the app submits the signed transaction to the
Stellar network.

## What happens when you change a policy

1. **Connect Freighter.** The app asks Freighter for access and reads the
   public account address and active network.
2. **Confirm the change.** Before requesting a transaction, the app checks
   that the connected network matches the network configured for this
   dashboard (`VITE_STELLAR_NETWORK_PASSPHRASE`).
3. **Prepare the transaction.** The app sends the requested policy change
   and the owner's public address to Bridle Backend. The backend builds and
   simulates the Soroban transaction, then returns an unsigned transaction
   envelope containing its XDR and network passphrase.
4. **Check and sign.** Just before signing, the app reads Freighter's live
   account and network again. It checks that the account is still the
   connected account and that both Freighter and the transaction envelope
   match the dashboard's configured network. The app then gives the unsigned
   XDR to Freighter, where you review and approve the signature.
5. **Submit and wait.** Freighter returns the signed transaction XDR to the
   app. The app submits it directly to Soroban RPC and polls for the result.
   When the transaction succeeds, the app refreshes the policy it displays.

```mermaid
sequenceDiagram
    actor Owner
    participant App as Bridle Frontend
    participant Backend as Bridle Backend
    participant Freighter
    participant RPC as Stellar Soroban RPC

    Owner->>App: Connect wallet
    App->>Freighter: Request access
    Freighter-->>App: Public address and active network
    Owner->>App: Confirm policy change
    App->>App: Check connected network against dashboard network

    alt Connected network does not match
        App-->>Owner: Stop and explain how to switch networks
    else Connected network matches
        App->>Backend: Request unsigned policy transaction
        Backend-->>App: Unsigned XDR and network passphrase
        App->>Freighter: Read live account and network
        Freighter-->>App: Current account and network
        App->>App: Check account and both transaction networks

        alt Account unavailable/changed or a network does not match
            App-->>Owner: Block signing and explain what to fix
        else Checks pass
            App->>Freighter: Request signature for unsigned XDR
            Note over Owner,Freighter: Owner reviews and approves in Freighter
            Freighter-->>App: Signed transaction XDR
            App->>RPC: Submit signed transaction
            RPC-->>App: Submission hash
            loop Poll up to 20 times for a final result
                App->>RPC: Check transaction status
                RPC-->>App: Transaction status
            end
            App-->>Owner: Show result; refresh policy after success
        end
    end
```

## If the network does not match

The dashboard has a configured target network, and Freighter must be set to
that same network. A mismatch is checked before the backend builds a
transaction and again immediately before Freighter is asked to sign. The
app also rejects an envelope built for a different network. In each case,
signing is blocked and the app explains that nothing was signed; switch
Freighter to the dashboard's network and try again.

If Freighter is locked or its active account changed after connection, the
app also stops before signing. Reconnect or unlock Freighter, then retry.

## What the app never sees: your private key

Your private key stays under Freighter's control. The app never reads,
stores, or sends it to Bridle Backend or the network. The app gives Freighter
the unsigned transaction and receives only the signed transaction XDR back
after you approve it. The public account address is used to request the
transaction; it is not the private key.
