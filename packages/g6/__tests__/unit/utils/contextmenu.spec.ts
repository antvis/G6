import { getContentFromItems } from '@/src/plugins/contextmenu/util';

describe('contextmenu', () => {
  it('getContentFromItems', () => {
    expect(
      getContentFromItems([
        { name: 'expand', value: 'expand' },
        { name: 'collapse', value: 'collapse' },
      ]),
    ).toEqual(`
    <ul class="g6-contextmenu-ul">
      <li  class="g6-contextmenu-li" value="expand">expand</li><li  class="g6-contextmenu-li" value="collapse">collapse</li>
    </ul>
  `);
  });

  it('renders item names as text and preserves quoted values without creating extra elements', () => {
    const name = '<b>Tom &amp; Jerry</b>';
    const value = `a"><span>test</span> &amp; 'b'`;
    const menu = document.createElement('div');
    menu.innerHTML = getContentFromItems([{ name, value }]);

    const item = menu.querySelector('li')!;
    expect(item.childElementCount).toBe(0);
    expect(item.textContent).toBe(name);
    expect(item.getAttribute('value')).toBe(value);
  });
});
