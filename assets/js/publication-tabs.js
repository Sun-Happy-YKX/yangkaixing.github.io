const publicationSection = document.querySelector('[data-publication-tabs]');

if (publicationSection) {
  const tabList = publicationSection.querySelector('[role="tablist"]');
  const tabs = Array.from(tabList.querySelectorAll('[role="tab"]'));
  const panels = tabs.map((tab) => document.getElementById(tab.getAttribute('aria-controls')));

  function selectPublicationTab(activeTab, focusTab = false) {
    tabs.forEach((tab, index) => {
      const selected = tab === activeTab;
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
      panels[index].hidden = !selected;
    });

    if (focusTab) {
      activeTab.focus();
    }
  }

  tabs.forEach((tab, index) => {
    const panel = panels[index];
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', tab.id);
    panel.tabIndex = 0;
    panel.querySelector('.publication-panel-heading').hidden = true;
    tab.addEventListener('click', () => selectPublicationTab(tab));

    tab.addEventListener('keydown', (event) => {
      let targetIndex;
      switch (event.key) {
        case 'ArrowLeft':
          targetIndex = (index + tabs.length - 1) % tabs.length;
          break;
        case 'ArrowRight':
          targetIndex = (index + 1) % tabs.length;
          break;
        case 'Home':
          targetIndex = 0;
          break;
        case 'End':
          targetIndex = tabs.length - 1;
          break;
        default:
          return;
      }

      event.preventDefault();
      selectPublicationTab(tabs[targetIndex], true);
    });
  });

  selectPublicationTab(tabs[0]);
  tabList.hidden = false;
}
