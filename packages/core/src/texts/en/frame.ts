/** English texts of the area "frame"; the type makes every German text required here. */
import type { frame as de } from "../de/frame.js";

export const frame: typeof de = {
  situations: {
    einzel: {
      name: "Single workstation without network",
      say: "One machine, one user, no connection to others.",
      about: "The program runs on a single machine of one user. The machine has no connection to other machines, and nobody connects to it.",
    },
    "einzel-internet": {
      name: "Single workstation with internet access",
      say: "One machine, one user; the program may go onto the internet, nobody connects to it.",
      about: "The program runs on a single machine of one user. The machine has a connection to the internet, and the program reaches services there. Nobody connects to the machine.",
    },
    mobil: {
      name: "Tablet or smartphone",
      say: "An app on a mobile device of one user; it may go onto the network, nobody connects to it.",
      about: "The program runs as an app on a tablet or smartphone of one user. The device is often on the move and in foreign networks, it can be lost or stolen, and the app is delivered to many. It reaches services in the network. Nobody connects to the device.",
    },
    platz: {
      name: "Workstation in the intranet",
      say: "Runs at the user's place and uses services in the own network.",
      about: "The program runs on a user's workstation in the own network. It reaches services there. Nobody connects to the workstation.",
    },
    dienst: {
      name: "Service in the intranet",
      say: "Runs on a server and is used from the own network.",
      about: "The program runs as a service on a server in the own network. It can be reached from machines there, not from the internet. It reaches services in the own network.",
    },
    internet: {
      name: "Service reachable from the internet",
      say: "Runs on a server and can be reached by anyone.",
      about: "The program runs as a service on a server and can be reached by anyone from the internet. It reaches services in the own network and on the internet.",
    },
  },
  points: {
    SN1: "Does not go onto the network",
    SN2: "Takes no connections",
    SN3: "Connections only to services in the own network",
    SN4: "Sign-in at every entry",
    SN5: "Nothing goes over the network unencrypted",
  },
  why: {
    RE4: "Several use a service at once; without limits a single request brings it down.",
    RE1: "The program depends on services in the network that can fail.",
    SE2: "Every entry can be reached by strangers; where trust ends must be settled.",
    DF1: "What a stranger enters is to be followed to every exit.",
    SC2: "A publicly reachable service becomes open to attack through every known vulnerability of its packages.",
    DS2: "A mobile device gets lost or stolen; what lies on it must be protected according to its need for protection.",
    DF2: "An app is delivered to many; a secret built into it can be read out of it by anyone.",
  },
  owner: "ainalyxr, built in",
  version: "Version 3",
  unknown: "not known yet",
  catalogueLabel: (name: string, version: string) => `${name} · version ${version}`,
  optionSay: (version: string, owner: string) => `Version ${version} · by ${owner}`,
  problem: {
    notSet: "The target environment is not laid down.",
    gone: (key: string) => `The chosen catalogue "${key}" is no longer there or can no longer be read. Its points do not count. Lay down the target environment again.`,
    lost: "The position set no longer exists in the picture. Set the project again.",
    notPlaced: "The project is set on no node in the picture of the environment.",
  },
};
