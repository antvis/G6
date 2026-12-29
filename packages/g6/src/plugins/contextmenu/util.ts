/**
 * <zh/> 右键菜单显示项目。
 * <en/> The item of the right-click menu.
 */
export type Item = {
  /**
   * <zh/> 菜单项显示的名字。
   * <en/> The name of the menu item.
   */
  name: string;
  /**
   * <zh/> 菜单项对应的值。
   * <en/> The value corresponding to the menu item.
   */
  value: string;
};

const HTML_ESCAPE_MAP: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

function escapeHtml(value: string): string {
  return String(value).replace(/[&<>"']/g, (character) => HTML_ESCAPE_MAP[character]);
}

/**
 * Get the content of the right-click menu.
 * @param items - context menu items
 * @returns HTML string
 */
export function getContentFromItems(items: Item[]) {
  return `
    <ul class="g6-contextmenu-ul">
      ${items
        .map(
          ({ name, value }) => `<li  class="g6-contextmenu-li" value="${escapeHtml(value)}">${escapeHtml(name)}</li>`,
        )
        .join('')}
    </ul>
  `;
}

/**
 * Style of the right-click menu, same with `tooltip`.
 */
export const CONTEXTMENU_CSS = `
  .g6-contextmenu {
    font-size: 12px;
    background-color: rgba(255, 255, 255, 0.96);
    border-radius: 4px;
    overflow-x: hidden;
    overflow-y: auto;
    max-height: calc(100% - 8px);
    box-shadow: rgba(0, 0, 0, 0.12) 0px 6px 12px 0px;
    transition: visibility 0.2s cubic-bezier(0.23, 1, 0.32, 1) 0s, left 0.4s cubic-bezier(0.23, 1, 0.32, 1) 0s, top 0.4s cubic-bezier(0.23, 1, 0.32, 1) 0s;
  }

  .g6-contextmenu::-webkit-scrollbar {
    width: 6px;
  }

  .g6-contextmenu::-webkit-scrollbar-thumb {
    background-color: rgba(0, 0, 0, 0.2);
    border-radius: 3px;
  }

  .g6-contextmenu::-webkit-scrollbar-thumb:hover {
    background-color: rgba(0, 0, 0, 0.3);
  }

  .g6-contextmenu-ul {
    max-width: 256px;
    min-width: 96px;
    list-style: none;
    padding: 0;
    margin: 0;
  }

  .g6-contextmenu-li {
    padding: 8px 12px;
    cursor: pointer;
    user-select: none;
  }

  .g6-contextmenu-li:hover {
    background-color: #f5f5f5;
    cursor: pointer;
  }
`;
