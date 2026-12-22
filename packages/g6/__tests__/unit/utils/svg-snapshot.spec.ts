import { toMatchSVGSnapshot } from '@@/utils/to-match-svg-snapshot';
import { existsSync, mkdtempSync, readFileSync, rmdirSync, unlinkSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { join, relative } from 'path';

describe('SVG snapshots', () => {
  it('accepts either checkout line ending and reports paths for real differences', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'svg-snapshot-'));
    const expected = join(dir, 'circle.svg');
    const actual = join(dir, 'circle-actual.svg');
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.innerHTML = '<circle r="5"/>';
    const main = { getContextService: () => ({ getDomElement: () => svg }) };
    const layers = { main } as unknown as Parameters<typeof toMatchSVGSnapshot>[0];

    try {
      writeFileSync(expected, '<svg/>');
      const mismatch = await toMatchSVGSnapshot(layers, dir, 'circle');
      expect(mismatch.pass).toBe(false);
      expect(mismatch.message()).toContain(relative(process.cwd(), expected));
      expect(mismatch.message()).toContain(relative(process.cwd(), actual));

      const content = readFileSync(actual, 'utf8');
      expect(content).toContain('\n');
      expect(content).not.toContain('\r');
      for (const eol of ['\n', '\r\n']) {
        writeFileSync(expected, content.replace(/\n/g, eol));
        expect((await toMatchSVGSnapshot(layers, dir, 'circle')).pass).toBe(true);
      }
    } finally {
      for (const file of [expected, actual]) {
        if (existsSync(file)) unlinkSync(file);
      }
      rmdirSync(dir);
    }
  });
});
