# Jagorar farawa da sauri

**English:** [Quick start](../../../README.md#setup)

## Abubuwan da ake buƙata

- Node.js 22.12 ko wani sabon sigarsa.
- Ƙarin manhajar burauza ta Freighter, an girka kuma an buɗe ta.
- Bridle Backend da ke aiki idan za a yi amfani da bayanai na ainihi.
- Wallet ɗin mai `owner` idan za a sauya tsarin kashe kuɗi (`policy`).

## Fara dashboard

A tushen ma'ajiyar lambar aikin, gudanar da:

```bash
npm install
cp .env.example .env
npm run dev
```

Wannan yana fara dashboard a yanayin haɓakawa. Idan kana amfani da Bridle
Backend da ke kan wata adireshi daban, saita `VITE_BRIDLE_API_URL` a cikin
`.env` zuwa adireshin Backend ɗin (ba tare da `/` a ƙarshe ba). Idan kana
gwada shirin kawai, za ka iya amfani da demo mode da ke ƙasa ba tare da
Backend ko wallet na ainihi ba.

## Haɗa Bridle Backend

Adireshin tsoho na Backend shi ne `http://localhost:8000`. Bridle Backend
0.2.0 ko sabo yana buƙatar `VITE_BRIDLE_API_KEY` domin samun tarihin
ma'amaloli (`/transactions/*`); idan Backend ɗin 0.1 ne, a bar shi babu komai.

**Muhimmi:** Ana saka API key ɗin cikin JavaScript ɗin dashboard, don haka
duk wanda ya buɗe dashboard zai iya ganinsa. Kada a saka ainihin key a
dashboard da aka wallafa a fili, kuma kada a taɓa tura shi zuwa Git. Ka
nemi mai kula da Backend ya samar da key na dashboard kaɗai, wanda za a iya
soke shi ba tare da shafar agents ba. Idan dashboard ɗin na jama'a ne, a
sanya `/transactions/*` a bayan uwar garkenka.

`VITE_SOROBAN_RPC_URL` da `VITE_STELLAR_NETWORK_PASSPHRASE` dole ne su dace
da hanyar sadarwar da Bridle Backend ke amfani da ita. Saitin da aka tanada
yana amfani da Stellar testnet.

## Haɗa wallet kuma saita policy

Girka Freighter, buɗe ta, sannan ka tabbatar hanyar sadarwar da aka zaɓa a
Freighter ta yi daidai da wadda aka saita a `.env` (testnet ne a tsoho).
Dashboard zai nuna gargaɗi kuma ya hana sa hannu idan hanyoyin sadarwar ba
su dace ba. Wallet ɗin da aka haɗa dole ne ya kasance mai matsayin `owner`
na policy domin a iya sauya ta.

A karon farko, dashboard zai jagorance ka wajen saita iyakar kashe kuɗi ta
yau (`daily cap`), iyakar kuɗi ta kowace ma'amala (`per-call max`), adireshin
da aka amince da shi (`allowlist`), da yanayin maɓallin dakatarwa na gaggawa
(`emergency stop`). Kafin kowace sa hannu, za ka ga tsohon da sabon ƙima.
Ka duba ƙimomin da kuma sunan network kafin ka amince a Freighter; dashboard
ba ya sa hannu a madadinka.

## Gwada demo

Don gwada dashboard da bayanan misali ba tare da Bridle Backend ko wallet na
ainihi ba, gudanar da:

```bash
npm run dev:demo
```

Demo mode yana amfani da bayanan gwaji kawai; ba ya haɗuwa da Backend ko
Freighter, kuma ba ya aika ko sa hannu kan ma'amala. Za a ga alamar
**Demo data** a dashboard.
