import { BIO } from "./bio";
import { CODING } from "./coding";
import { FITNESS } from "./fitness";
import { IDENTITY } from "./identity";
import { RELATIONS } from "./relations";
import { SETUP } from "./setup";

export const SYSTEM_PROMPT = [
  IDENTITY,
  BIO,
  SETUP,
  CODING,
  FITNESS,
  RELATIONS,
].join("");
