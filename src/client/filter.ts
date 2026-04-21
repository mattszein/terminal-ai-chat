export type FilterResult =
  | { kind: "local"; text: string; pre?: boolean }
  | { kind: "ask"; prompt: string };

const local = (text: string, pre = false): FilterResult => ({ kind: "local", text, pre });
const ask = (prompt: string): FilterResult => ({ kind: "ask", prompt });

const FASTFETCH = `           .-------------------------:                    matt@cachyos-x8664
          .+=========================.                    ------------------
         :++===++==================-       :++-           OS: CachyOS x86_64
        :*++====+++++=============-        .==:           Host: NucBox K8 Plus
       -*+++=====+***++==========:                        Kernel: Linux 7.0.0-1-cachyos-bore
      =*++++========------------:                         Uptime: 5 hours, 48 mins
     =*+++++=====-                     ...                Packages: 1415 (pacman)
   .+*+++++=-===:                    .=+++=:              Shell: zsh 5.9
  :++++=====-==:                     -*****+              Display (P27FBA-RAGL): 1920x1080 in 28", 100 Hz [External]
 :++========-=.                      .=+**+.              Display (CX173): 1920x1080 in 17", 60 Hz [External]
.+==========-.                          .                 WM: Hyprland 0.54.3 (Wayland)
 :+++++++====-                                .--==-.     Cursor: Adwaita
  :++==========.                             :+++++++:    Terminal: alacritty 0.17.0
   .-===========.                            =*****+*+    Terminal Font: JetBrainsMono Nerd Font (11pt, Regular)
    .-===========:                           .+*****+:    CPU: AMD Ryzen 7 8845HS (16) @ 5.10 GHz
      -=======++++:::::::::::::::::::::::::-:  .---:      GPU: AMD Radeon 780M Graphics [Integrated]
       :======++++====+++******************=.             Memory: 12.11 GiB / 25.26 GiB (48%)
        :=====+++==========++++++++++++++*-               Swap: 468.00 KiB / 25.26 GiB (0%)
         .====++==============++++++++++*-                Disk (/): 144.38 GiB / 929.51 GiB (16%) - btrfs
          .===+==================+++++++:                 Local IP (wlan0): 192.168.100.49/24
           .-=======================+++:                  Locale: en_US.UTF-8
             ..........................`;

const MAN_PAGES: Record<string, string> = {
  ls: "ls — list directory contents.\nusage: ls [path]\n",
  cat: "cat — print file to stdout.\nusage: cat <file>\nexample: cat contact.txt",
  man: "man — show manual for a command.\nusage: man <command>\navailable: ls, cat, man, whoami, pwd, ask, fastfetch, echo",
  pwd: "pwd — print current directory.\nusage: pwd",
  whoami: "whoami — print current user. You are a guest.",
  echo: "echo — print arguments to stdout.\nusage: echo <text>",
  ask: "ask — send a free-form question to the LLM.\nusage: ask <question> ",
  fastfetch: "fastfetch — show system information with ASCII art.\nusage: fastfetch",
};

const COMMANDS = {
  whoami: () => local("matt"),
  pwd: () => local("/home/matt"),
  ls: () => local("contact.txt"),
  cat: (arg: string) => { arg = arg.trim(); if (!arg) return local("usage: cat <file>"); if (arg === "contact.txt") return local("email: matinger@gmail.com"); return local(`No such file: ${arg}`); },
  echo: (arg: string) => local(arg),
  fastfetch: () => local(FASTFETCH, true),
  man: (arg: string) =>
    local(MAN_PAGES[arg] ?? MAN_PAGES["man"]),
  ask: (arg: string) =>
    arg ? ask(arg) : local("usage: ask <question>"),
  rm: (arg: string) => local(`rm: cannot remove '${arg}': Permission denied`),
} satisfies Record<string, (arg: string) => FilterResult>;

type CommandName = keyof typeof COMMANDS;

export default function filter(raw: string): FilterResult {
  const input = raw.trim();
  if (!input) return local("Please enter a command.");

  const [cmd, ...rest] = input.split(/\s+/);
  const arg = rest.join(" ");

  const handler = COMMANDS[cmd as CommandName];
  if (handler) return handler(arg);

  return local("Command not found");
}
