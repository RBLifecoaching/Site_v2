// Menu, événements passés, rappel de la prochaine date.
{
  const $ = (s, r = document) => r.querySelector(s);

  // Ce qui est passé disparaît, même entre deux publications
  const maintenant = Date.now();
  document.querySelectorAll('[data-fin]').forEach((el) => { if (maintenant > Date.parse(el.dataset.fin)) el.remove(); });
  document.querySelectorAll('[data-si-vide]').forEach((el) => { if (!$(el.dataset.siVide)) el.hidden = false; });

  // Rappel d'événement : après la moitié de la page, une fois tous les 14 jours
  const rappel = $('#rappel');
  if (rappel) {
    const cle = 'rappel:' + rappel.dataset.cle;
    const lire = () => { try { return +localStorage.getItem(cle) || 0; } catch { return 0; } };
    const noter = () => { try { localStorage.setItem(cle, Date.now()); } catch { /* navigation privée */ } };
    const cacher = () => { rappel.hidden = true; noter(); };
    if (maintenant - lire() > 14 * 864e5) {
      const guetter = () => {
        const lu = (scrollY + innerHeight) / document.documentElement.scrollHeight;
        if (lu > 0.5 && scrollY > 500) { rappel.hidden = false; removeEventListener('scroll', guetter); }
      };
      addEventListener('scroll', guetter, { passive: true });
    }
    $('#fermer').addEventListener('click', cacher);
    $('.btn', rappel).addEventListener('click', noter);
    addEventListener('keydown', (e) => { if (e.key === 'Escape' && !rappel.hidden) cacher(); });
  }
}
