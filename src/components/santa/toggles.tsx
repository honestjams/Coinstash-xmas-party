"use client";

import { useOptimistic, useTransition } from "react";
import { Switch } from "@/components/ui/switch";
import { setGiftReady, setSantaOptIn } from "@/app/(app)/actions";

export function GiftReadyToggle({ initial }: { initial: boolean }) {
  const [pending, start] = useTransition();
  const [value, setValue] = useOptimistic(initial);
  return (
    <Switch
      checked={value}
      disabled={pending}
      label={value ? "Gift bought ✅" : "Gift bought?"}
      description={value ? "Legend. Wrap it and bring it on the 11th." : "Tick this once it's sorted."}
      onChange={(v) =>
        start(async () => {
          setValue(v);
          await setGiftReady(v);
        })
      }
    />
  );
}

export function OptInToggle({ initial, locked }: { initial: boolean; locked: boolean }) {
  const [pending, start] = useTransition();
  const [value, setValue] = useOptimistic(initial);
  return (
    <Switch
      checked={value}
      disabled={pending || locked}
      label="I'm in for Secret Santa"
      description={
        locked ? "The draw's done — ask Josh if you need to change this." : "Switch off if you'd rather sit this one out."
      }
      onChange={(v) =>
        start(async () => {
          setValue(v);
          await setSantaOptIn(v);
        })
      }
    />
  );
}
