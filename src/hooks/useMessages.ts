import { useState, useMemo } from "react";
import { CONVERSATIONS } from "@/components/layout/Sidebar.constants";
import type { Channel, Conversation } from "@/types";

export function useMessages() {
  const [activeConvId, setActiveConvId] = useState("1");
  const [convChannel, setConvChannel] = useState<Channel>("inapp");
  const [composerChannel, setComposerChannel] = useState<Channel>("inapp");
  const [draft, setDraft] = useState("");

  const activeConv = useMemo<Conversation>(() => {
    for (const tab of Object.values(CONVERSATIONS))
      for (const sect of tab) {
        const f = sect.items.find((c) => c.id === activeConvId);
        if (f) return f;
      }
    return CONVERSATIONS.dms[0].items[0];
  }, [activeConvId]);

  const isExternal = !!activeConv.external;
  const effectiveConvChannel: Channel = isExternal ? "sms" : convChannel;

  const selectConversation = (c: Conversation) => {
    setActiveConvId(c.id);
    setConvChannel(c.defaultChannel);
    setComposerChannel(c.defaultChannel);
  };

  return {
    activeConvId,
    activeConv,
    isExternal,
    convChannel,
    setConvChannel,
    composerChannel,
    setComposerChannel,
    effectiveConvChannel,
    draft,
    setDraft,
    selectConversation,
  };
}
