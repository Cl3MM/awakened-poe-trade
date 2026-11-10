# Flip Scanner

The Flip Scanner compares the executed price of an item against Chaos Orbs with its implied price through Divine Orbs.

## Data source and account safety

The scanner only reads GGG's documented public Currency Exchange history endpoint:

```text
GET https://web.poecdn.com/api/currency-exchange/<completed-hour>
```

It does not:

- place, cancel, or modify an order;
- interact with the game client;
- send whispers;
- inspect live listings;
- use an account token.

A scan requests the last 12 completed hourly snapshots. Results are cached in memory, so refreshing during the same hour creates no additional API traffic. The current incomplete hour is never requested.

All trades must remain manual. Do not build automatic order placement or automatic game input on top of this feature.

## Price-fixing resistance

Listings are deliberately not used. Every hourly price is a volume-weighted average of completed trades:

```text
VWAP = total quote currency traded / total base currency traded
```

The scanner then uses the median of the 12 hourly VWAP differences. A result is marked suspicious when it has:

- incomplete history;
- inconsistent arbitrage direction;
- less than 20,000 Chaos of median hourly turnover;
- a median edge above 15%;
- volatile hourly margins;
- an atypical latest hour.

The default filter also requires at least 75% confidence. These checks reduce the impact of isolated abnormal trades but cannot guarantee that the displayed margin is still executable.

## Reading a result

`Chaos → achat → Divine` means the item historically cost less when bought with Chaos than the amount obtained by selling it for Divine Orbs. The inverse route follows the opposite discrepancy.

Margins are historical, gross, and before order-book slippage. The projected profit assumes the entire configured capital can be executed at the displayed hourly VWAP; it is only a comparison aid. Always check the live in-game order book, available depth, gold cost, and achievable ratios before placing an order.
