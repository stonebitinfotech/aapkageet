/*
 * Runs the section scripts in page order, each at the position it had in the original page.
 *
 * HTML inserted by React (innerHTML) never runs <script> tags, so every placeholder is
 * replaced with a fresh <script> element. Scripts run as classic scripts, exactly like the
 * original inline scripts: same global scope, and an error in one does not stop the others.
 */
export function runPageScripts(scripts) {
  for (const { id, code } of scripts) {
    const placeholder = document.querySelector(`script[data-page-script="${id}"]`);
    const script = document.createElement('script');
    script.textContent = code;

    if (placeholder) placeholder.replaceWith(script);
    else document.body.appendChild(script);
  }
}
