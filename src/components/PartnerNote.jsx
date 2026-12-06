// Aviso de link de parceiro (afiliado), com a página que explica.
import { t, useT } from '../state/i18n.js';

export function PartnerNote({ plural = true, className = 'partner-note' }) {
  useT();
  return (
    <small className={className}>
      {t(plural ? 'partnernote.plural' : 'partnernote.single')}{t('partnernote.text')}{' '}
      <a href="parceiros.html" target="_blank" rel="noopener">{t('partnernote.more')}<span className="sr-only">{t('partnernote.sr')}</span></a>
    </small>
  );
}
