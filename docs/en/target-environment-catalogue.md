# Target environment catalogue: file format

[English](target-environment-catalogue.md) | [Deutsch](../de/zielumgebung-katalog.md)

A catalogue describes, for ainalyxr, the target environment you mean the software for: which points of the fixed catalogue are mandatory there, which points of its own the environment adds, and, if you draw one, a picture of the environment. It is chosen in the step "Frame", before the first question goes to a model; the classification shows the choice at S13 and has you confirm it. How it is used in a review is described in the [user guide](user-guide.md#use-and-risks).

The format carries a number (`ainalyxr_katalog`) so that it can change. There are two forms: form 1 without and form 2 with a picture of the environment. ainalyxr reads both.

## German keys

The keys of the file and the tokens of the rules are German, in every language of ainalyxr, by design: a catalogue file reads the same whichever language the app is set to, and a file written in a German installation works in an English installation and the other way round. Values that are free text (names, descriptions, reasons, point texts) are in whatever language you write them; ainalyxr never translates them. The tables below give an English gloss for each key.

## Where the file goes

Catalogues lie as JSON files in the folder `kataloge` in ainalyxr's data folder, normally `~/.ainalyxr/kataloge/` (or `kataloge` under the folder named by `AINALYXR_DATA`). The Frame names the folder under "Own target environment". A file is on offer as soon as it lies there; ainalyxr reads the folder anew each time it is shown. There is no import through the interface, and ainalyxr reads catalogues from no other place, in particular never from the reviewed project. What the app itself writes into this folder is described under [What the app writes](#what-the-app-writes).

The file name without `.json` is the key ainalyxr stores with the project. Renaming the file makes it a different catalogue for ainalyxr.

## Examples

Two invented examples:

- [offline-workstation.json](../../examples/catalogues/offline-workstation.json) in form 1 and [with-picture.json](../../examples/catalogues/with-picture.json) in form 2, with English values;
- [offline-workstation.de.json](../../examples/catalogues/offline-workstation.de.json) and [with-picture.de.json](../../examples/catalogues/with-picture.de.json), the same with German values.

They do not lie in the folder of catalogues. To try one, copy it there.

## The keys

| Key | Gloss | Required | Content |
| --- | --- | --- | --- |
| `ainalyxr_katalog` | ainalyxr catalogue (form) | yes | the number 1 or 2 |
| `name` | name | yes | name of the environment, up to 120 characters |
| `fassung` | version | yes | text up to 40 characters, or a whole number |
| `betreiber` | responsible | yes | who is responsible for the catalogue, up to 120 characters |
| `beschreibung` | description | yes | the environment in words, up to 2000 characters |
| `pflicht` | mandatory | no | points of the fixed catalogue that become mandatory here |
| `punkte` | points | no | points of the environment's own, at most 100 |
| `abdeckung` | coverage | no | coverage target for TE4 in percent, a whole number from 80 to 100 |
| `umgebung` | environment | no, form 2 only | the picture of the environment, see below |

In form 1, `pflicht` or `punkte` must have an entry, or `abdeckung` must be set. In form 2 the picture is enough: a catalogue may consist of the picture alone. In form 1, `umgebung` is an unknown key, and the file is not read.

An entry in `pflicht`:

| Key | Gloss | Content |
| --- | --- | --- |
| `punkt` | point | a point of the fixed catalogue, for example `SC2` |
| `grund` | reason | up to 500 characters |

A point that does not apply to the project does not become mandatory through this. Whether it applies is decided by the classification.

`abdeckung` raises the coverage target of TE4 above the fixed 80 % (decision 87). A value below 80, above 100
or with decimals makes the whole file unreadable: a catalogue only tightens, it never lowers the target. TE4 then
names the environment's target. ainalyxr measures no coverage; the measurement still comes from outside.

An entry in `punkte`:

| Key | Gloss | Content |
| --- | --- | --- |
| `id` | id | `EN` and a number, for example `EN1` |
| `text` | text | up to 300 characters |
| `pflicht` | mandatory | `true` or `false` |
| `regel` | rule | optional; see [The rules](#the-rules) |

Without a rule the point is text only, and the reviewer judges it without a comparison.

## The picture of the environment (form 2)

The picture describes what exists in the environment and who reaches whom. It is your statement; ainalyxr does not check whether the environment is so. The picture makes nothing mandatory and switches nothing off. It has an effect at a point only through the rule `wege`.

```json
"umgebung": {
  "zonen": ["Internet", "DMZ", "Intranet"],
  "knoten": [
    { "id": "db", "zone": "Intranet", "name": "Database server", "art": "Server",
      "namen": ["db.warehouse.example"],
      "dienste": [{ "id": "db-pg", "name": "Warehouse database", "protokoll": "PostgreSQL", "port": 5432 }] }
  ],
  "wege": [{ "von": "app", "nach": "db-pg" }]
}
```

| Part | Gloss | Content |
| --- | --- | --- |
| `zonen` | zones | names of the zones, from outside to inside, at most 12, each up to 80 characters and only once |
| `knoten` | nodes | at most 200. Each with the keys in the next table |
| `dienste` | services | per node at most 30. Each with the keys in the table after that |
| `wege` | routes | at most 1000. `von` (from) is a node, `nach` (to) a service of another node. Each route only once. A route has a direction: from the one that opens the connection to the service that accepts it |

A node in `knoten`:

| Key | Gloss | Content |
| --- | --- | --- |
| `id` | id | lower-case letters, digits and hyphens, up to 40 characters, unique |
| `zone` | zone | one of the zones |
| `name` | name | up to 80 characters |
| `art` | kind | free text up to 40 characters, for example server, workstation, printer |
| `fremd` | third-party | optional; `true`: belongs to a third party |
| `namen` | names | optional; up to 20 names or addresses of the node in the network, each up to 253 characters |
| `dienste` | services | the services of the node |

A service in `dienste`:

| Key | Gloss | Content |
| --- | --- | --- |
| `id` | id | as for a node, unique across all services |
| `name` | name | up to 80 characters |
| `protokoll` | protocol | free text up to 30 characters |
| `port` | port | 1 to 65535 |

Protocol and port stand at the service, not at the route. The kind of a node changes nothing in the comparison. Only the protocol and port of a service and the `namen` of a node are compared.

**Where the project stands** is not in the file. The reviewer sets it in the app, on a node or there as one of its services. That is the reviewer's statement, belongs to the frame and is stored with the project. S13 confirms it. ainalyxr proposes no position.

## The rules

A rule has exactly one key.

| Rule | Gloss | Meaning | Outcome of the comparison |
| --- | --- | --- | --- |
| `{ "verboten": "Netz" }` | forbidden | this kind of effect must not occur | hits with places, or "nothing found" |
| `{ "erlaubte_pakete": ["a", "b"] }` | allowed packages | only these third-party packages; at most 500 names of up to 100 characters | "not on the list" with places, "all on the list", or nothing read |
| `{ "zeigen": "Schreiben" }` | show | show places of this kind, because ainalyxr cannot decide them | places, or "nothing found" |
| `{ "wege": "hinaus" }` | routes: out | connections only along the routes the picture shows from the project's node | places without a direct route, "all on routes", "nothing found", or no comparison while the project stands on no node |
| `{ "wege": "herein" }` | routes: in | reachable only as the service the project is set as in the picture | a listening entry without a service in the picture, set as a service, or "nothing found" |

The rule `wege` exists only in a file with a picture. Without a point that carries this rule, the app still shows the comparison with the routes; it then counts at no point.

The kinds that `verboten` and `zeigen` can refer to are the kinds ainalyxr reads without AI through name lists:

| Token | Gloss | What the name list looks for |
| --- | --- | --- |
| `Netz` | network | network access |
| `Programme` | programs | the start of another program |
| `Eingang` | entry | a listening entry that accepts connections |
| `Schreiben` | writing | writing or replacing data in files or databases |
| `Nebenläufig` | concurrent | threads, processes or asynchronous tasks |

## What the comparison says and what it does not

- It compares names. A hit evidences the line, not the behaviour; it is a place to look at and no verdict.
- "Nothing found" never means "complied with". The name lists are written for Python, JavaScript, TypeScript and Java; in other languages they find nothing.
- For packages, the name from the project file counts, ignoring case. Versions and what a package loads in turn are not compared.

A comparison does not set a verdict. The point stays open until the reviewer judges it at the check point.

## How what was read is laid onto routes

For each line ainalyxr takes for a network access, it reads two things without AI:

- **The protocol**, from the name of the library: `requests`, `httpx`, `aiohttp`, `urllib`, `http.client`, `fetch`, `axios`, `HttpClient`, `HttpURLConnection`, `OkHttpClient`, `RestTemplate`, `WebClient` (HTTP or HTTPS); `paramiko`, `asyncssh`, `pysftp` (SSH or SFTP); `psycopg`, `psycopg2`, `asyncpg`, `pg8000` (PostgreSQL); `pymysql`, `MySQLdb`, `mysql.connector` (MySQL); `smtplib` (SMTP); `ftplib` (FTP); `ldap3` (LDAP or LDAPS); `pymongo`, `MongoClient` (MongoDB); `redis` (Redis); `pika` (AMQP); `WebSocket`.
- **The target**, only where an address with a scheme stands literally in the same line, for example `https://portal.supplier.example/api`. The scheme then counts as the protocol, and name and port are read. Where the address comes from configuration, a variable or the environment, the target is not read, and the app says so.

Against the routes from the project's node, an access read has one of six states:

| State | Meaning |
| --- | --- |
| matches a route | the address in the code belongs to a node (`namen`), and a direct route leads to its service with this protocol; a port read is the port of the service |
| matches by protocol | a direct route leads to a service with this protocol; the target is not read |
| only through an intermediate node | no direct route, but one through one or more further nodes. Whether the code uses them and whether they pass the connection on, neither picture nor code says |
| no route | not drawn in the picture. Whether the connection fails in the environment, this does not say |
| own computer | `localhost` and the like; does not leave the node |
| not compared | no protocol is known for the access, or the project stands on no node |

Protocols are compared ignoring case. A service with a protocol for which ainalyxr knows no library name never matches anything read; the app says so while you describe it. What comes in is compared only by whether the project is set as a service: port and protocol in the code are not compared. Statements of the overview about the network (L8) stand beside a line when they name the same file, and apart otherwise; ainalyxr does not map words onto nodes.

## What the app writes

ainalyxr writes into the folder of catalogues only on a click of the user, and only two things:

- **Create a new target environment** (in the Frame, under "Own target environment"): a new file in form 2 with name, responsible, description, version 1 and an empty picture. The file name is made from the name. An existing file is never replaced.
- **Save** in the picture: the described picture and the version, into the file the picture was opened from. ainalyxr writes only if the file still has the content it was opened with, and it reads the result as strictly as any file before writing. `name`, `betreiber`, `beschreibung`, `pflicht` and `punkte` stay as they are. The file is rewritten in a uniform layout; manual indentation and key order are lost.

Points and rules of a catalogue stand only in the file for now; the app has no input for them yet. After saving, the file has a different content, and what is said under [Binding](#binding) applies.

## What a catalogue cannot do

It switches no point off and makes no point less strict. There is no key for that.

## When a file is not read

All or nothing. An unknown key, a wrong type, an unknown point, a duplicate id, more than 256,000 bytes, not UTF-8, or a link make the file unreadable. Likewise in the picture: an unknown zone, a route from an unknown node or to an unknown service, a route to the node's own service, a duplicate route, a port outside 1 to 65535, a rule `wege` without a picture.

Such a file is not on offer, and the Frame names it with the reason. Nothing is repaired or skipped, because a silently dropped rule would look like one that was complied with. At most 50 files of the folder are read; with more, the Frame says that the others cannot be chosen.

## Binding

The confirmation of S13 is bound to the content of the file (SHA-256). When it changes, S13 is open again, a laid-down classification no longer holds, and ainalyxr names what has changed against the confirmed catalogue. When the file is no longer there, its points no longer count, the step "Frame" is incomplete, and the target environment has to be set there again.

The position of the project in the picture is part of what S13 confirms: setting, moving or lifting it opens S13 again. If the node or service of the position no longer exists after a change of the picture, ainalyxr says so, and the comparison with the routes is missing until the project is set again.
