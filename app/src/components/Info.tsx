import { Drawer } from "vaul";
import { useStore } from "../store/store";

export default function Info() {
  const open = useStore((state) => state.infoOpen);
  const setInfoOpen = useStore((state) => state.setInfoOpen);

  return (
    <Drawer.Root open={open} onOpenChange={setInfoOpen}>
      <Drawer.Portal>
        <Drawer.Overlay className="fixed inset-0 bg-black/40" />
        <Drawer.Content className="bg-gray-100 h-fit fixed bottom-0 left-0 right-0 outline-none">
          <div className="p-4 bg-white">hello</div>
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  );
}
