import React, { useEffect } from "react";
import "./explore.css";

import { pushToLog } from "./Terminal";
import { networkTask, sendEvent } from "../network";
import { Header } from "./Header";

import "../commands";
import { EVENT_EVENT } from "../../../events";


const startMessages: string[] = [
  "Leave your shoes at the door.",
  "Mudgolt stands for Multi User Dungeon... The other four letters represent a secret blend of herbs and spices for legal reasons I am unable to share.",
  "Mudgolt was invented in 1972 in an attempt to communicate with multi dimensional beings. But it turned out to be the ultimate tool for humans to communicate too!",
  "This version of Mudgolt was discovered on a floppy disk in a yard sale in 1986. It was later uploaded to the internet in the 2020s.",
  "Somebody loves you.",
  "This is the real metaverse"
];

const init = async () => {
  await networkTask();

  console.log("Client started");

  const randomMessage = startMessages[Math.floor(Math.random() * startMessages.length)];
  pushToLog(`Welcome to MUDGOLT! ${randomMessage}`);
  pushToLog(`Type /help for a list of commands.`);
  sendEvent(EVENT_EVENT, "/event check");
};

export const Explore: React.FC = () => {
  useEffect(() => {
    init().catch(console.error);
  }, []);

  return <Header />;
};
