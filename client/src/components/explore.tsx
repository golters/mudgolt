import { networkEmitter } from "../network/events"
import { WINDOW_EVENT, NPC_UPDATE_EVENT } from "../../../events"
import type { Npc } from "../../../@types"
import { closeAllGlyphWindows, buildWindow, setWindowPortrait } from "./windowManager"
import React, { useEffect } from "react";
import "./explore.css";

import { pushToLog, Terminal } from "./Terminal";
import { networkTask, sendEvent } from "../network";
import { Header } from "./Header";
import { TodayProvider } from "./ChatTimestamp"
import { Toolbar } from "./Toolbar";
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
  pushToLog(/* html */ `Welcome to MUDGOLT! <small>${randomMessage}</small>`);
  pushToLog(/* html */ `Type <code>/help</code> for a list of commands.`);
  sendEvent(EVENT_EVENT, "/event check");
};

export const Explore: React.FC = () => {
  useEffect(() => {
    init().catch(console.error);
    const openWindow = () => { buildWindow() }
    const updatePortrait = (npcs: Npc[]) => setWindowPortrait(npcs[0]?.icon)
    networkEmitter.on(WINDOW_EVENT, openWindow)
    networkEmitter.on(NPC_UPDATE_EVENT, updatePortrait)
    return () => {
      networkEmitter.off(WINDOW_EVENT, openWindow)
      networkEmitter.off(NPC_UPDATE_EVENT, updatePortrait)
      closeAllGlyphWindows()
    };
  }, []);

  return (
    <TodayProvider>
      <Toolbar />
      <Header />
      <Terminal />
    </TodayProvider>
  );
};

