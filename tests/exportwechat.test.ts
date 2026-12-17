import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it } from 'vitest';
import { ExportDialog } from '@/editor/ExportDialog';
import { setLang } from '@/i18n';

const renderDialog = (lang: 'en' | 'zh') => {
  setLang(lang);
  return renderToStaticMarkup(createElement(ExportDialog));
};

afterEach(() => setLang('en'));

describe('ExportDialog WeChat mini game option', () => {
  it('is shown in the Chinese interface', () => {
    const html = renderDialog('zh');
    expect(html).toContain('微信小游戏');
    expect(html).toContain('README.wechat.md');
  });

  it('is hidden in the English interface', () => {
    const html = renderDialog('en');
    expect(html).toContain('Export');
    expect(html).not.toContain('WeChat mini game');
    expect(html).not.toContain('README.wechat.md');
  });
});
