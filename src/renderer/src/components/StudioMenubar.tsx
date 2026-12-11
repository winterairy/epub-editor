import type { Command } from "../../../shared/commands";
import { browserReserved, menu } from "../../../shared/menu";
import {
  Menubar,
  MenubarContent,
  MenubarItem,
  MenubarMenu,
  MenubarSeparator,
  MenubarShortcut,
  MenubarTrigger,
} from "./ui/menubar";

// 앱 메뉴. 정의는 shared/menu.ts 한 곳에 있다. Alt나 F10을 누르면 첫 메뉴로 포커스가 온다(dispatch.ts).
export function StudioMenubar({
  desktop,
  onCommand,
}: {
  desktop: boolean;
  onCommand: (command: Command) => void;
}) {
  return (
    <Menubar className="studio-menubar" aria-label="앱 메뉴">
      {menu.map(({ label, items }) => (
        <MenubarMenu key={label}>
          <MenubarTrigger>{label}</MenubarTrigger>
          <MenubarContent>
            {items
              .filter((item) => desktop || !item.desktopOnly)
              .map((item) => [
                item.separatorBefore && (
                  <MenubarSeparator key={`${item.command}-line`} />
                ),
                <MenubarItem
                  key={item.command}
                  onSelect={() => onCommand(item.command)}
                >
                  {item.label}
                  {item.shortcut &&
                    (desktop || !browserReserved.has(item.shortcut)) && (
                      <MenubarShortcut>{item.shortcut}</MenubarShortcut>
                    )}
                </MenubarItem>,
              ])}
          </MenubarContent>
        </MenubarMenu>
      ))}
    </Menubar>
  );
}
