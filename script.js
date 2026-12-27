document.addEventListener('DOMContentLoaded', () => {
  // --- HELPERS ---
  const escapeHTML = (str) => {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  };

  // --- STATE ---
  let draftList = [];
  let currentDraftId = null;
  let activeList = {
    name: 'My Shopping List',
    model: 'shopping',
    items: [] // { id, name, val1, val2, qty, bought: false, actualPrice: '' }
  };
  let savedDrafts = [];
  let savedListsHistory = [];
  let pendingExportReceipt = null;
  let pendingConfirmCallback = null;

  // --- DOM ELEMENTS ---
  // Navigation
  const navTabs = document.querySelectorAll('.nav-tab-btn');
  const appViews = document.querySelectorAll('.app-view');
  const navDraftsBadge = document.getElementById('nav-drafts-badge');
  const headerDraftsBtn = document.getElementById('btn-header-drafts');
  const headerDraftsCount = document.getElementById('header-drafts-count');

  // Step 1: List Builder
  const selectModel = document.getElementById('list-model-select');
  const listNameInput = document.getElementById('list-name-input');
  const addItemCard = document.getElementById('add-item-card');
  const btnCloseQuickEntry = document.getElementById('btn-close-quick-entry');

  const lblBox1 = document.getElementById('lbl-box1');
  const lblBox2 = document.getElementById('lbl-box2');
  const lblBox3 = document.getElementById('lbl-box3');

  const val1Input = document.getElementById('item-box1-input');
  const val2Input = document.getElementById('item-box2-input');
  const val3Input = document.getElementById('item-box3-input');
  const itemNameInput = document.getElementById('item-name-input');

  const btnAddItem = document.getElementById('btn-add-item-to-list');
  const draftListContainer = document.getElementById('draft-list-items');
  const draftEmptyNotice = document.getElementById('draft-empty-state');
  const draftCountBadge = document.getElementById('draft-count-badge');
  const draftSubtotalBadge = document.getElementById('draft-subtotal-badge');
  const btnSaveDraft = document.getElementById('btn-save-draft');
  const btnProceedToBuy = document.getElementById('btn-proceed-to-buy');

  // Step 2: Purchasing Mode
  const activeListTitle = document.getElementById('active-list-title');
  const activeListModelBadge = document.getElementById('active-list-model-badge');
  const purchaseListContainer = document.getElementById('purchase-list-items');
  const btnAbortPurchase = document.getElementById('btn-abort-purchase');
  const btnCreateBill = document.getElementById('btn-create-bill');

  // Step 3: Final Receipt
  const receiptListTitle = document.getElementById('receipt-list-title');
  const receiptDateStamp = document.getElementById('receipt-date-stamp');
  const receiptTableBody = document.getElementById('receipt-table-body');
  const receiptTotalPrice = document.getElementById('receipt-total-price');
  const btnDownloadReceiptStep3 = document.getElementById('btn-download-receipt-step3');
  const btnFinishReceipt = document.getElementById('btn-finish-receipt');

  // Drafts View
  const draftsListFeed = document.getElementById('drafts-list-feed');
  const draftsViewCount = document.getElementById('drafts-view-count');

  // Saved Lists View
  const savedListsFeed = document.getElementById('saved-lists-feed');
  const btnClearHistory = document.getElementById('btn-clear-history');

  // Explore Templates View
  const modelCards = document.querySelectorAll('.model-card');

  // Lightbox Modal, Export Format Sheet & Confirm Dialog
  const detailsModal = document.getElementById('bill-details-modal');
  const modalClose = document.getElementById('btn-close-modal');
  const modalBody = document.getElementById('bill-modal-body');
  const modalOverlayBg = document.getElementById('modal-overlay-bg');

  const exportFormatSheet = document.getElementById('export-format-sheet');
  const exportSheetOverlay = document.getElementById('export-sheet-overlay');
  const btnExportPdf = document.getElementById('btn-export-pdf');
  const btnExportTxt = document.getElementById('btn-export-txt');
  const btnCloseExportSheet = document.getElementById('btn-close-export-sheet');

  const confirmDialogModal = document.getElementById('confirm-dialog-modal');
  const confirmModalOverlay = document.getElementById('confirm-modal-overlay');
  const confirmDialogTitle = document.getElementById('confirm-dialog-title');
  const confirmDialogMessage = document.getElementById('confirm-dialog-message');
  const btnConfirmCancel = document.getElementById('btn-confirm-cancel');
  const btnConfirmOk = document.getElementById('btn-confirm-ok');

  // --- TOAST NOTIFICATIONS ---
  const showToast = (message) => {
    const container = document.getElementById('toast-container');
    if (!container) return;

    container.innerHTML = '';
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.textContent = message;
    container.appendChild(toast);

    setTimeout(() => {
      toast.remove();
    }, 3000);
  };

  // --- VIEW ROUTING ---
  const switchView = (targetViewId) => {
    undockQuickEntryBar(true);

    appViews.forEach(view => {
      if (view.getAttribute('id') === targetViewId) {
        view.classList.add('active');
      } else {
        view.classList.remove('active');
      }
    });

    navTabs.forEach(tab => {
      if (tab.getAttribute('data-view') === targetViewId) {
        tab.classList.add('active');
      } else {
        tab.classList.remove('active');
      }
    });

    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  navTabs.forEach(tab => {
    tab.addEventListener('click', () => {
      const viewId = tab.getAttribute('data-view');
      switchView(viewId);
    });
  });

  if (headerDraftsBtn) {
    headerDraftsBtn.addEventListener('click', () => {
      switchView('view-drafts');
    });
  }

  // --- STEP WIZARD ROUTING ---
  const switchStep = (stepNumber) => {
    undockQuickEntryBar(true);
    const stepContainers = document.querySelectorAll('.step-container');
    stepContainers.forEach(container => {
      if (container.getAttribute('id') === `create-step-${stepNumber}`) {
        container.classList.add('active');
      } else {
        container.classList.remove('active');
      }
    });
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  // --- MODEL/TEMPLATE DEFINITIONS ---
  const modelConfigs = {
    shopping: {
      badge: 'Departmental Store',
      shortLabel: 'Groceries',
      box1: { label: 'Weight (kg/g)', placeholder: 'e.g. 2, 500', type: 'text' },
      box2: { label: 'Est. Price (₹)', placeholder: 'e.g. 150', type: 'number' },
      box3: { label: 'Quantity (Qty)', placeholder: '1', type: 'number' }
    },
    electronics: {
      badge: 'Electronics & Hardware',
      shortLabel: 'Electronics',
      box1: { label: 'Length (meters)', placeholder: 'e.g. 5m, 10m', type: 'text' },
      box2: { label: 'Size (inch)', placeholder: 'e.g. 15 inch', type: 'text' },
      box3: { label: 'Quantity (Qty)', placeholder: '1', type: 'number' }
    },
    paints: {
      badge: 'Paints & Coatings',
      shortLabel: 'Paints',
      box1: { label: 'Volume (litre)', placeholder: 'e.g. 4L, 10L', type: 'text' },
      box2: { label: 'Est. Price (₹)', placeholder: 'e.g. 650', type: 'number' },
      box3: { label: 'Quantity (Qty)', placeholder: '1', type: 'number' }
    },
    restaurant: {
      badge: 'Restaurant',
      shortLabel: 'Dining',
      box1: { label: 'Table / Room', placeholder: 'e.g. Table 4', type: 'text' },
      box2: { label: 'Est. Price (₹)', placeholder: 'e.g. 350', type: 'number' },
      box3: { label: 'Quantity (Qty)', placeholder: '2', type: 'number' }
    }
  };

  const updateFormFieldsForModel = (modelKey) => {
    const config = modelConfigs[modelKey];
    if (!config) return;

    lblBox1.textContent = config.box1.label;
    if (modelKey === 'shopping') {
      document.getElementById('unit-toggle-wrapper').style.display = 'flex';
    } else {
      document.getElementById('unit-toggle-wrapper').style.display = 'none';
    }
    val1Input.setAttribute('placeholder', config.box1.placeholder);
    val1Input.setAttribute('type', config.box1.type);
    val1Input.value = '';

    lblBox2.textContent = config.box2.label;
    val2Input.setAttribute('placeholder', config.box2.placeholder);
    val2Input.setAttribute('type', config.box2.type);
    val2Input.value = '';

    lblBox3.textContent = config.box3.label;
    val3Input.setAttribute('placeholder', config.box3.placeholder);
    val3Input.setAttribute('type', config.box3.type);
    val3Input.value = '1';

    renderDraftList();
  };

  selectModel.addEventListener('change', () => {
    updateFormFieldsForModel(selectModel.value);
  });

  // --- STICKY INPUT BAR ABOVE KEYBOARD (TYPING UX) ---
  let isInteractingInAddCard = false;
  let interactionResetTimer = null;
  let focusOutTimer = null;

  const markInteractingInCard = () => {
    isInteractingInAddCard = true;
    clearTimeout(interactionResetTimer);
    interactionResetTimer = setTimeout(() => {
      isInteractingInAddCard = false;
    }, 350);
  };

  const dockQuickEntryBar = () => {
    if (!addItemCard) return;
    addItemCard.classList.add('docked-keyboard-bar');
    document.body.classList.add('typing-bar-active');
  };

  const undockQuickEntryBar = (shouldBlur = false) => {
    if (!addItemCard) return;
    addItemCard.classList.remove('docked-keyboard-bar');
    document.body.classList.remove('typing-bar-active');
    if (shouldBlur) {
      const active = document.activeElement;
      if (active && addItemCard.contains(active)) {
        active.blur();
      }
    }
  };

  if (addItemCard) {
    addItemCard.addEventListener('pointerdown', markInteractingInCard);
    addItemCard.addEventListener('touchstart', markInteractingInCard, { passive: true });

    addItemCard.addEventListener('focusin', (e) => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT')) {
        clearTimeout(focusOutTimer);
        dockQuickEntryBar();
      }
    });

    addItemCard.addEventListener('focusout', () => {
      clearTimeout(focusOutTimer);
      focusOutTimer = setTimeout(() => {
        if (!addItemCard.contains(document.activeElement) && !isInteractingInAddCard) {
          undockQuickEntryBar(false);
        }
      }, 180);
    });
  }

  if (btnCloseQuickEntry) {
    btnCloseQuickEntry.addEventListener('click', () => {
      undockQuickEntryBar(true);
    });
  }

  // Native keyboard callback from MainActivity.java
  window.onNativeKeyboardChange = (imeVisible) => {
    if (!imeVisible && !isInteractingInAddCard) {
      if (addItemCard && addItemCard.classList.contains('docked-keyboard-bar')) {
        undockQuickEntryBar(true);
      }
    }
  };

  // --- STEP 1: ITEMS ADDED RENDERING (TOP CARD) ---
  const calculateDraftEstTotal = (items, modelKey) => {
    if (modelKey === 'electronics') return 0;
    return items.reduce((sum, item) => sum + (parseFloat(item.val2) || 0), 0);
  };

  const renderDraftList = () => {
    const currentModel = selectModel.value;
    const estSubtotal = calculateDraftEstTotal(draftList, currentModel);

    if (draftCountBadge) {
      draftCountBadge.textContent = String(draftList.length);
    }
    if (draftSubtotalBadge) {
      if (currentModel === 'electronics') {
        draftSubtotalBadge.style.display = 'none';
      } else {
        draftSubtotalBadge.style.display = 'inline-block';
        draftSubtotalBadge.textContent = `Est. ₹${estSubtotal.toFixed(2)}`;
      }
    }

    if (draftList.length === 0) {
      draftEmptyNotice.style.display = 'block';
      draftListContainer.innerHTML = '';
      btnProceedToBuy.disabled = true;
      return;
    }

    draftEmptyNotice.style.display = 'none';
    btnProceedToBuy.disabled = false;
    draftListContainer.innerHTML = '';

    draftList.forEach((item, index) => {
      const li = document.createElement('li');
      li.className = 'draft-item-row';

      let specHTML = '';
      if (item.val1) {
        specHTML += `<span>${escapeHTML(modelConfigs[currentModel].box1.label.split(' ')[0])}: ${escapeHTML(item.val1)}</span>`;
      }
      if (item.val2) {
        const prefix = currentModel === 'electronics' ? 'Size' : 'Est';
        const valDisp = currentModel === 'electronics' ? escapeHTML(item.val2) : `₹${escapeHTML(item.val2)}`;
        specHTML += `<span>${prefix}: ${valDisp}</span>`;
      }
      if (item.qty) {
        specHTML += `<span>Qty: ${escapeHTML(item.qty)}</span>`;
      }

      li.innerHTML = `
        <div class="draft-item-info">
          <h4>${escapeHTML(item.name)}</h4>
          <div class="draft-item-specs">
            ${specHTML}
          </div>
        </div>
        <button type="button" class="btn-delete-item" data-index="${index}" aria-label="Delete item">
          <svg viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" stroke-width="2.5" fill="none">
            <polyline points="3 6 5 6 21 6"/>
            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
          </svg>
        </button>
      `;

      draftListContainer.appendChild(li);
    });

    // Delete handlers
    draftListContainer.querySelectorAll('.btn-delete-item').forEach(btn => {
      btn.addEventListener('click', () => {
        const index = parseInt(btn.getAttribute('data-index'), 10);
        draftList.splice(index, 1);
        renderDraftList();
      });
    });
  };

  // Add Item handler (keeps focus on Item Name for rapid entry)
  const addCurrentItemToDraft = () => {
    markInteractingInCard();
    const name = itemNameInput.value.trim();
    if (!name) {
      showToast('Please enter an item name.');
      itemNameInput.focus();
      return;
    }

    let val1 = val1Input.value.trim();
    if (val1 && document.getElementById('unit-toggle-wrapper').style.display !== 'none') {
      const checkedUnit = document.querySelector('input[name="weight-unit"]:checked');
      const unit = checkedUnit ? checkedUnit.value : 'kg';
      val1 = `${val1} ${unit}`;
    }
    const val2 = val2Input.value.trim();
    const qty = parseInt(val3Input.value, 10) || 1;

    draftList.push({
      name: name,
      val1: val1,
      val2: val2,
      qty: qty
    });

    // Clear inputs and keep focus on Item Name
    itemNameInput.value = '';
    val1Input.value = '';
    val2Input.value = '';
    val3Input.value = '1';

    renderDraftList();

    // Scroll newly added item into view in the upper list without stealing focus
    const lastRow = draftListContainer.lastElementChild;
    if (lastRow) {
      lastRow.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }

    itemNameInput.focus();
  };

  btnAddItem.addEventListener('click', addCurrentItemToDraft);

  [itemNameInput, val1Input, val2Input, val3Input].forEach(inp => {
    inp.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        addCurrentItemToDraft();
      }
    });
  });

  // --- DRAFTS PERSISTENCE & DEDICATED DRAFTS SCREEN ---
  const saveDraftsLocal = () => {
    try {
      localStorage.setItem('listking_drafts', JSON.stringify(savedDrafts));
    } catch (e) {
      console.warn('localStorage drafts save failed:', e);
    }
  };

  const loadDraftsLocal = () => {
    try {
      const raw = localStorage.getItem('listking_drafts');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          savedDrafts = parsed.filter(d => d && d.status === 'draft');
        }
      }
    } catch (e) {
      console.warn('localStorage drafts load failed:', e);
    }
    updateDraftBadges();
    renderDraftsFeed();
  };

  const updateDraftBadges = () => {
    const count = savedDrafts.length;
    if (headerDraftsCount) {
      headerDraftsCount.textContent = String(count);
    }
    if (draftsViewCount) {
      draftsViewCount.textContent = `${count} ${count === 1 ? 'draft' : 'drafts'}`;
    }
    if (navDraftsBadge) {
      if (count > 0) {
        navDraftsBadge.style.display = 'inline-block';
        navDraftsBadge.textContent = count > 99 ? '99+' : String(count);
      } else {
        navDraftsBadge.style.display = 'none';
      }
    }
  };

  const saveCurrentAsDraft = () => {
    if (draftList.length === 0) {
      showToast('Add at least one item before saving a draft.');
      return;
    }

    const title = listNameInput.value.trim() || 'My Shopping List';
    const model = selectModel.value;
    const draftId = currentDraftId || ('draft_' + Date.now());

    const draftRecord = {
      id: draftId,
      name: title,
      model: model,
      status: 'draft',
      updatedAt: Date.now(),
      items: draftList.map(i => ({
        name: i.name,
        val1: i.val1,
        val2: i.val2,
        qty: i.qty
      }))
    };

    const existingIdx = savedDrafts.findIndex(d => d.id === draftId);
    if (existingIdx !== -1) {
      savedDrafts.splice(existingIdx, 1);
    }
    savedDrafts.unshift(draftRecord);
    currentDraftId = draftId;

    saveDraftsLocal();
    updateDraftBadges();
    renderDraftsFeed();
    showToast('List saved to Drafts');
  };

  if (btnSaveDraft) {
    btnSaveDraft.addEventListener('click', saveCurrentAsDraft);
  }

  const openDraftInStep1 = (draft) => {
    selectModel.value = draft.model || 'shopping';
    updateFormFieldsForModel(selectModel.value);
    listNameInput.value = draft.name || 'My Shopping List';
    draftList = (draft.items || []).map(i => ({
      name: i.name,
      val1: i.val1 || '',
      val2: i.val2 || '',
      qty: i.qty || 1
    }));
    currentDraftId = draft.id;
    renderDraftList();
    switchStep(1);
    switchView('view-create-list');
  };

  const openDraftInStep2 = (draft) => {
    const model = draft.model || 'shopping';
    selectModel.value = model;
    updateFormFieldsForModel(model);
    listNameInput.value = draft.name || 'My Shopping List';
    draftList = (draft.items || []).map(i => ({
      name: i.name,
      val1: i.val1 || '',
      val2: i.val2 || '',
      qty: i.qty || 1
    }));
    currentDraftId = draft.id;
    renderDraftList();

    launchPurchaseMode(draft.name || 'My Shopping List', model, draftList);
    switchView('view-create-list');
  };

  const renderDraftsFeed = () => {
    if (!draftsListFeed) return;
    updateDraftBadges();

    if (savedDrafts.length === 0) {
      draftsListFeed.innerHTML = `
        <div class="empty-saved-state">
          <p>No saved drafts yet.</p>
          <p style="font-size: 0.78rem; margin-top: 6px;">Build a list in Create List and tap "Save as Draft" to resume later.</p>
        </div>
      `;
      return;
    }

    draftsListFeed.innerHTML = '';

    savedDrafts.forEach(draft => {
      const card = document.createElement('div');
      card.className = 'draft-card';

      const dateObj = new Date(draft.updatedAt || Date.now());
      const dateStr = dateObj.toLocaleString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });

      const modelCfg = modelConfigs[draft.model] || modelConfigs.shopping;
      const itemCount = (draft.items || []).length;
      const estTotal = calculateDraftEstTotal(draft.items || [], draft.model);
      const statsText = draft.model === 'electronics'
        ? `${itemCount} ${itemCount === 1 ? 'item' : 'items'}`
        : `${itemCount} ${itemCount === 1 ? 'item' : 'items'} • Est. ₹${estTotal.toFixed(2)}`;

      card.innerHTML = `
        <div class="draft-card-top">
          <div class="draft-card-title-wrap">
            <span class="draft-template-badge">${escapeHTML(modelCfg.badge)}</span>
            <h3>${escapeHTML(draft.name)}</h3>
          </div>
          <button type="button" class="btn-delete-draft" aria-label="Delete draft">
            <svg viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" stroke-width="2.3" fill="none">
              <polyline points="3 6 5 6 21 6"/>
              <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
            </svg>
          </button>
        </div>
        <div class="draft-card-meta">
          <span class="draft-card-stats">${escapeHTML(statsText)}</span>
          <span>Edited ${escapeHTML(dateStr)}</span>
        </div>
        <div class="draft-card-actions">
          <button type="button" class="btn btn-primary btn-sm btn-continue-draft">Continue Shopping</button>
          <button type="button" class="btn btn-secondary btn-sm btn-edit-draft">Edit List</button>
        </div>
      `;

      card.querySelector('.btn-continue-draft').addEventListener('click', () => {
        openDraftInStep2(draft);
      });

      card.querySelector('.btn-edit-draft').addEventListener('click', () => {
        openDraftInStep1(draft);
      });

      card.querySelector('.btn-delete-draft').addEventListener('click', () => {
        savedDrafts = savedDrafts.filter(d => d.id !== draft.id);
        if (currentDraftId === draft.id) {
          currentDraftId = null;
        }
        saveDraftsLocal();
        renderDraftsFeed();
        showToast('Draft removed');
      });

      draftsListFeed.appendChild(card);
    });
  };

  // --- PROCEED TO STEP 2 (BUY MODE) ---
  const launchPurchaseMode = (listTitle, modelKey, sourceItems) => {
    activeList = {
      name: listTitle || 'My Shopping List',
      model: modelKey,
      items: sourceItems.map(item => {
        let initialPrice = '';
        if (modelKey !== 'electronics' && item.val2) {
          initialPrice = item.val2;
        }
        return {
          id: 'item_' + Math.random().toString(36).substr(2, 9),
          name: item.name,
          val1: item.val1,
          val2: item.val2,
          qty: item.qty,
          bought: false,
          actualPrice: initialPrice
        };
      })
    };

    activeListTitle.textContent = activeList.name;
    activeListModelBadge.textContent = (modelConfigs[activeList.model] || modelConfigs.shopping).badge;

    renderPurchaseChecklist();
    switchStep(2);
  };

  btnProceedToBuy.addEventListener('click', () => {
    if (draftList.length === 0) return;
    launchPurchaseMode(listNameInput.value.trim() || 'My Shopping List', selectModel.value, draftList);
  });

  // --- STEP 2: ACTIVE PURCHASING MODE ---
  const renderPurchaseChecklist = () => {
    purchaseListContainer.innerHTML = '';

    activeList.items.forEach(item => {
      const li = document.createElement('li');
      li.className = `purchase-item-row ${item.bought ? 'bought' : ''}`;

      let detailsText = '';
      if (item.val1) detailsText += `${item.val1}`;
      if (item.qty) detailsText += detailsText ? ` x ${item.qty} Qty` : `${item.qty} Qty`;
      if (item.val2 && activeList.model !== 'electronics') detailsText += ` | Est: ₹${item.val2}`;

      const hasPriceColumn = activeList.model !== 'electronics';
      const priceInputHTML = hasPriceColumn ? `
        <div class="purchase-price-input-group">
          <label>₹</label>
          <input type="number" class="price-box-input" value="${escapeHTML(item.actualPrice)}" placeholder="Price" min="0" data-id="${escapeHTML(item.id)}">
        </div>
      ` : '';

      li.innerHTML = `
        <div class="checkbox-wrapper" data-id="${escapeHTML(item.id)}">
          <div class="custom-checkbox">✓</div>
          <div>
            <span class="item-buy-name">${escapeHTML(item.name)}</span>
            <span class="item-buy-spec">${escapeHTML(detailsText)}</span>
          </div>
        </div>
        ${priceInputHTML}
      `;

      purchaseListContainer.appendChild(li);
    });

    purchaseListContainer.querySelectorAll('.checkbox-wrapper').forEach(row => {
      row.addEventListener('click', () => {
        const id = row.getAttribute('data-id');
        const item = activeList.items.find(i => i.id === id);
        if (item) {
          item.bought = !item.bought;
          renderPurchaseChecklist();
        }
      });
    });

    purchaseListContainer.querySelectorAll('.price-box-input').forEach(input => {
      input.addEventListener('input', () => {
        const id = input.getAttribute('data-id');
        const item = activeList.items.find(i => i.id === id);
        if (item) {
          item.actualPrice = input.value;
        }
      });
    });
  };

  btnAbortPurchase.addEventListener('click', () => {
    switchStep(1);
  });

  btnCreateBill.addEventListener('click', () => {
    switchStep(3);
    renderReceipt();
  });

  // --- STEP 3: FINAL RECEIPT ---
  const renderReceipt = () => {
    receiptListTitle.textContent = activeList.name;
    const now = new Date();
    receiptDateStamp.textContent = now.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });

    receiptTableBody.innerHTML = '';
    let totalPrice = 0;

    const boughtItems = activeList.items.filter(i => i.bought);

    if (boughtItems.length === 0) {
      receiptTableBody.innerHTML = `
        <tr>
          <td colspan="3" style="text-align: center; color: #888; padding: 20px;">No items marked as bought.</td>
        </tr>
      `;
      receiptTotalPrice.textContent = activeList.model !== 'electronics' ? '₹0.00' : '—';
      return;
    }

    boughtItems.forEach(item => {
      const tr = document.createElement('tr');

      let detailsHTML = '';
      if (item.val1) detailsHTML += `${item.val1}`;
      if (item.qty) detailsHTML += detailsHTML ? ` (x${item.qty})` : `${item.qty} Qty`;

      const priceVal = parseFloat(item.actualPrice) || 0;
      totalPrice += priceVal;

      const priceDisplay = activeList.model !== 'electronics' ? `₹${priceVal.toFixed(2)}` : '—';

      tr.innerHTML = `
        <td>
          <strong style="display:block">${escapeHTML(item.name)}</strong>
        </td>
        <td class="text-right receipt-item-details">${escapeHTML(detailsHTML)}</td>
        <td class="text-right" style="font-weight: 600">${escapeHTML(priceDisplay)}</td>
      `;

      receiptTableBody.appendChild(tr);
    });

    receiptTotalPrice.textContent = activeList.model !== 'electronics' ? `₹${totalPrice.toFixed(2)}` : '—';
  };

  // Finish receipt, save to local history, clean up draft if applicable, return to home
  btnFinishReceipt.addEventListener('click', () => {
    const boughtItems = activeList.items.filter(i => i.bought);
    let totalPrice = 0;
    if (activeList.model !== 'electronics') {
      totalPrice = boughtItems.reduce((acc, i) => acc + (parseFloat(i.actualPrice) || 0), 0);
    }

    const savedRecord = {
      id: 'bill_' + Date.now(),
      name: activeList.name,
      model: activeList.model,
      timestamp: Date.now(),
      totalAmount: totalPrice,
      totalBoughtCount: boughtItems.length,
      totalItemsCount: activeList.items.length,
      items: activeList.items.map(i => ({
        name: i.name,
        val1: i.val1,
        qty: i.qty,
        bought: i.bought,
        actualPrice: i.actualPrice
      }))
    };

    savedListsHistory.unshift(savedRecord);
    saveHistoryLocal();
    renderHistoryFeed();

    // Remove originating draft if completed
    if (currentDraftId) {
      savedDrafts = savedDrafts.filter(d => d.id !== currentDraftId);
      currentDraftId = null;
      saveDraftsLocal();
      renderDraftsFeed();
    }

    // Reset wizard
    draftList = [];
    renderDraftList();
    listNameInput.value = 'My Shopping List';

    switchStep(1);
    switchView('view-saved-lists');
  });

  // --- IN-APP CONFIRMATION DIALOG ---
  const closeConfirmDialog = () => {
    if (!confirmDialogModal) return;
    confirmDialogModal.classList.remove('active');
    confirmDialogModal.setAttribute('aria-hidden', 'true');
    pendingConfirmCallback = null;
  };

  const showConfirmDialog = ({ title, message, confirmLabel = 'Confirm', onConfirm }) => {
    if (!confirmDialogModal) {
      if (typeof onConfirm === 'function') onConfirm();
      return;
    }
    if (confirmDialogTitle) confirmDialogTitle.textContent = title || 'Confirm Action';
    if (confirmDialogMessage) confirmDialogMessage.textContent = message || 'Are you sure?';
    if (btnConfirmOk) btnConfirmOk.textContent = confirmLabel;
    pendingConfirmCallback = onConfirm;
    confirmDialogModal.classList.add('active');
    confirmDialogModal.setAttribute('aria-hidden', 'false');
  };

  if (btnConfirmCancel) btnConfirmCancel.addEventListener('click', closeConfirmDialog);
  if (confirmModalOverlay) confirmModalOverlay.addEventListener('click', closeConfirmDialog);
  if (btnConfirmOk) {
    btnConfirmOk.addEventListener('click', () => {
      const cb = pendingConfirmCallback;
      closeConfirmDialog();
      if (typeof cb === 'function') cb();
    });
  }

  // --- FREE RECEIPT EXPORT (PDF / TXT) ---
  const downloadSvg = `
    <svg viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" stroke-width="2.3" fill="none">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
      <polyline points="7 10 12 15 17 10"/>
      <line x1="12" y1="15" x2="12" y2="3"/>
    </svg>
  `;

  const openExportFormatSheet = () => {
    if (!exportFormatSheet) return;
    exportFormatSheet.classList.add('active');
    exportFormatSheet.setAttribute('aria-hidden', 'false');
  };

  const closeExportFormatSheet = () => {
    if (!exportFormatSheet) return;
    exportFormatSheet.classList.remove('active');
    exportFormatSheet.setAttribute('aria-hidden', 'true');
  };

  const buildStep3ReceiptPayload = () => {
    const modelCfg = modelConfigs[activeList.model] || modelConfigs.shopping;
    const isElect = activeList.model === 'electronics';
    const boughtItems = activeList.items.filter(i => i.bought);
    let totalPrice = 0;

    const formattedItems = boughtItems.map(item => {
      let details = '';
      if (item.val1) details += `${item.val1}`;
      if (item.qty) details += details ? ` (x${item.qty})` : `${item.qty} Qty`;

      const priceVal = parseFloat(item.actualPrice) || 0;
      totalPrice += priceVal;

      return {
        name: item.name,
        details: details || '—',
        price: isElect ? '—' : `₹${priceVal.toFixed(2)}`,
        bought: true
      };
    });

    return {
      title: activeList.name || 'My Bill',
      date: receiptDateStamp.textContent || new Date().toLocaleString('en-US'),
      model: activeList.model,
      modelLabel: modelCfg.badge,
      totalFormatted: isElect ? 'Completed' : `₹${totalPrice.toFixed(2)}`,
      items: formattedItems
    };
  };

  const buildRecordReceiptPayload = (record) => {
    const modelCfg = modelConfigs[record.model] || modelConfigs.shopping;
    const isElect = record.model === 'electronics';
    const dateObj = new Date(record.timestamp || Date.now());
    const dateStr = dateObj.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });

    const items = (record.items || []).filter(i => i.bought).map(item => {
      let details = '';
      if (item.val1) details += `${item.val1}`;
      if (item.qty) details += details ? ` (x${item.qty})` : `${item.qty} Qty`;
      const priceVal = parseFloat(item.actualPrice) || 0;

      return {
        name: item.name,
        details: details || '—',
        price: isElect ? '—' : `₹${priceVal.toFixed(2)}`,
        bought: true
      };
    });

    return {
      title: record.name || 'ListKing Receipt',
      date: dateStr,
      model: record.model,
      modelLabel: modelCfg.badge,
      totalFormatted: isElect ? 'Completed' : `₹${(record.totalAmount || 0).toFixed(2)}`,
      items: items
    };
  };

  const handleDownloadReceiptRequest = (receiptPayload) => {
    pendingExportReceipt = receiptPayload;
    openExportFormatSheet();
  };

  const buildPlainTextReceipt = (data) => {
    const width = 44;
    const eqLine = '='.repeat(width);
    const dashLine = '-'.repeat(width);
    const padRight = (str, len) => {
      const s = String(str || '');
      return s.length >= len ? s.slice(0, len - 1) + ' ' : s + ' '.repeat(len - s.length);
    };
    const padLeft = (str, len) => {
      const s = String(str || '');
      return s.length >= len ? s : ' '.repeat(len - s.length) + s;
    };

    const lines = [
      eqLine,
      '                 LISTKING',
      '        Smart Shopping List & Bill',
      eqLine,
      `List  : ${data.title}`,
      `Type  : ${(data.modelLabel || 'Shopping').toUpperCase()}`,
      `Date  : ${data.date}`,
      dashLine,
      `${padRight('ITEM', 20)}${padRight('DETAILS', 13)}${padLeft('PRICE', 11)}`,
      dashLine
    ];

    if (!data.items || data.items.length === 0) {
      lines.push('No items marked as bought.');
    } else {
      data.items.forEach(item => {
        const namePart = padRight(item.name.slice(0, 19), 20);
        const detPart = padRight((item.details || '').slice(0, 12), 13);
        const pricePart = padLeft(item.price || '—', 11);
        lines.push(`${namePart}${detPart}${pricePart}`);
        if (item.name.length > 19) {
          lines.push(`  ${item.name.slice(19)}`);
        }
      });
    }

    lines.push(dashLine);
    lines.push(`${padRight('TOTAL EXPENDITURE', 26)}${padLeft(data.totalFormatted, 18)}`);
    lines.push(eqLine);
    lines.push('Thank you for shopping with ListKing!');
    return lines.join('\n');
  };

  const exportReceiptAsTxt = (data) => {
    if (!data) return;
    const txt = buildPlainTextReceipt(data);
    const baseName = (data.title || 'ListKing_Receipt').replace(/[^a-zA-Z0-9_-]/g, '_');

    if (window.AndroidBridge && typeof window.AndroidBridge.exportTextReceipt === 'function') {
      window.AndroidBridge.exportTextReceipt(`${baseName}_receipt.txt`, txt);
      return;
    }

    // Browser fallback
    const blob = new Blob([txt], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${baseName}_receipt.txt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast('Plain-text receipt downloaded (.txt)');
  };

  const exportReceiptAsPdf = (data) => {
    if (!data) return;
    const baseName = (data.title || 'ListKing_Receipt').replace(/[^a-zA-Z0-9_-]/g, '_');

    if (window.AndroidBridge && typeof window.AndroidBridge.exportPdfReceipt === 'function') {
      window.AndroidBridge.exportPdfReceipt(`${baseName}_receipt.pdf`, JSON.stringify(data));
      return;
    }

    // Browser print fallback
    window.print();
  };

  if (btnDownloadReceiptStep3) {
    btnDownloadReceiptStep3.addEventListener('click', () => {
      handleDownloadReceiptRequest(buildStep3ReceiptPayload());
    });
  }

  if (btnCloseExportSheet) btnCloseExportSheet.addEventListener('click', closeExportFormatSheet);
  if (exportSheetOverlay) exportSheetOverlay.addEventListener('click', closeExportFormatSheet);

  if (btnExportPdf) {
    btnExportPdf.addEventListener('click', () => {
      closeExportFormatSheet();
      exportReceiptAsPdf(pendingExportReceipt);
    });
  }

  if (btnExportTxt) {
    btnExportTxt.addEventListener('click', () => {
      closeExportFormatSheet();
      exportReceiptAsTxt(pendingExportReceipt);
    });
  }

  // --- VIEW 3: SAVED LISTS & BILL HISTORY ---
  const saveHistoryLocal = () => {
    try {
      localStorage.setItem('listking_history', JSON.stringify(savedListsHistory));
    } catch (e) {
      console.warn('localStorage setItem is disabled:', e);
    }
  };

  const loadHistoryLocal = () => {
    try {
      const saved = localStorage.getItem('listking_history');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          savedListsHistory = parsed;
        }
      }
    } catch (e) {
      console.warn('localStorage getItem is disabled:', e);
      savedListsHistory = [];
    }
    renderHistoryFeed();
  };

  const renderHistoryFeed = () => {
    if (btnClearHistory) {
      const isEmpty = savedListsHistory.length === 0;
      btnClearHistory.disabled = isEmpty;
      btnClearHistory.style.display = isEmpty ? 'none' : 'inline-flex';
    }

    if (savedListsHistory.length === 0) {
      savedListsFeed.innerHTML = `
        <div class="empty-saved-state">
          <p>No saved bills yet</p>
          <p style="font-size: 0.75rem; margin-top: 6px;">Your completed grocery and gadget bills will appear here.</p>
        </div>
      `;
      return;
    }

    savedListsFeed.innerHTML = '';

    savedListsHistory.forEach(record => {
      const card = document.createElement('div');
      card.className = 'bill-history-card';
      card.setAttribute('data-id', record.id);

      const date = new Date(record.timestamp);
      const dateText = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: '2-digit' });

      const categoryLabel = (modelConfigs[record.model] || modelConfigs.shopping).shortLabel;
      const hasPrice = record.model !== 'electronics';
      const priceText = hasPrice ? `₹${record.totalAmount.toFixed(2)}` : 'Completed';

      card.innerHTML = `
        <div class="bill-history-info">
          <h3>${escapeHTML(record.name)}</h3>
          <div class="bill-history-meta">
            <span>${escapeHTML(categoryLabel)}</span>
            <span>${escapeHTML(dateText)}</span>
            <span>Bought ${record.totalBoughtCount}/${record.totalItemsCount}</span>
          </div>
        </div>
        <div class="bill-history-totals">
          <span class="bill-amount-tag">${escapeHTML(priceText)}</span>
          <span class="view-bill-btn">View Receipt</span>
        </div>
      `;

      card.addEventListener('click', () => {
        showReceiptDetailsModal(record);
      });

      savedListsFeed.appendChild(card);
    });
  };

  if (btnClearHistory) {
    btnClearHistory.addEventListener('click', () => {
      if (savedListsHistory.length === 0) {
        showToast('No saved bills to clear');
        return;
      }
      showConfirmDialog({
        title: 'Clear History',
        message: 'Clear all saved bills and receipts? This cannot be undone.',
        confirmLabel: 'Clear All',
        onConfirm: () => {
          savedListsHistory = [];
          try {
            localStorage.removeItem('listking_history');
          } catch (e) {
            console.warn('localStorage history remove failed:', e);
          }
          renderHistoryFeed();
          showToast('Saved bills history cleared');
        }
      });
    });
  }

  // --- VIEW 4: TEMPLATE EXPLORER ---
  modelCards.forEach(card => {
    const trigger = card.querySelector('.use-model-trigger');

    const startWithTemplate = (e) => {
      if (e) e.stopPropagation();
      const templateKey = card.getAttribute('data-template');

      selectModel.value = templateKey;
      updateFormFieldsForModel(templateKey);

      const friendlyTitles = {
        shopping: 'Grocery Rations',
        electronics: 'Electrical Hardware',
        paints: 'Wall Paints List',
        restaurant: 'Group Menu Order'
      };
      listNameInput.value = friendlyTitles[templateKey] || 'My Shopping List';

      currentDraftId = null;
      draftList = [];
      renderDraftList();

      switchView('view-create-list');
      switchStep(1);
    };

    card.addEventListener('click', startWithTemplate);
    if (trigger) trigger.addEventListener('click', startWithTemplate);
  });

  // --- RECEIPT LIGHTBOX DETAILS MODAL ---
  const showReceiptDetailsModal = (record) => {
    const date = new Date(record.timestamp);
    const dateText = date.toLocaleString('en-US', {
      month: 'short', day: 'numeric', year: 'numeric',
      hour: '2-digit', minute: '2-digit'
    });

    const isElect = record.model === 'electronics';
    const amountVal = isElect ? 'Completed' : `₹${record.totalAmount.toFixed(2)}`;

    modalBody.innerHTML = `
      <h3>${escapeHTML(record.name)}</h3>
      <p style="font-size: 0.75rem; color: var(--text-muted); margin-bottom: 16px;">
        📅 Date: ${escapeHTML(dateText)} &nbsp;&bull;&nbsp; Type: ${escapeHTML(record.model.toUpperCase())}
      </p>
      
      <table style="width: 100%; border-collapse: collapse; margin-bottom: 20px;">
        <thead>
          <tr style="border-bottom: 1px solid var(--border-light); font-size: 0.75rem; color: var(--text-muted); text-align: left;">
            <th style="padding-bottom: 8px;">Item</th>
            <th style="padding-bottom: 8px; text-align: right;">Spec</th>
            <th style="padding-bottom: 8px; text-align: right;">Price</th>
          </tr>
        </thead>
        <tbody>
          ${record.items.map(item => {
            const priceDisp = isElect ? '—' : `₹${(parseFloat(item.actualPrice) || 0).toFixed(2)}`;
            const specText = `${item.val1 || ''} ${item.qty ? `(x${item.qty})` : ''}`.trim();
            const strikeText = !item.bought ? 'text-decoration: line-through; opacity: 0.5;' : '';
            return `
              <tr style="border-bottom: 1px solid rgba(128,128,128,0.1); font-size: 0.85rem;">
                <td style="padding: 10px 0; ${strikeText}">${escapeHTML(item.name)}</td>
                <td style="padding: 10px 0; text-align: right; color: var(--text-muted);">${escapeHTML(specText)}</td>
                <td style="padding: 10px 0; text-align: right; font-weight: 600; ${strikeText}">${escapeHTML(priceDisp)}</td>
              </tr>
            `;
          }).join('')}
        </tbody>
      </table>
      
      <div style="border-top: 1.5px dashed var(--border-light); padding-top: 16px; display: flex; justify-content: space-between; font-family: var(--font-heading); font-size: 1.25rem; font-weight: 800;">
        <span>Total Amount</span>
        <span style="color: var(--success);">${escapeHTML(amountVal)}</span>
      </div>

      <div class="modal-download-wrap">
        <button type="button" class="btn-download-receipt is-free" id="btn-download-receipt-modal">
          <div class="download-btn-left">
            <span class="download-icon-wrap">${downloadSvg}</span>
            <div class="download-btn-text">
              <span class="download-btn-title">Download Receipt (PDF / TXT)</span>
              <span class="download-btn-sub">Save or share as PDF or Text (.txt)</span>
            </div>
          </div>
          <span class="download-format-pill">PDF • TXT</span>
        </button>
      </div>
    `;

    const modalDownloadBtn = document.getElementById('btn-download-receipt-modal');
    if (modalDownloadBtn) {
      modalDownloadBtn.addEventListener('click', () => {
        handleDownloadReceiptRequest(buildRecordReceiptPayload(record));
      });
    }

    detailsModal.classList.add('active');
    document.body.style.overflow = 'hidden';
  };

  const closeModal = () => {
    detailsModal.classList.remove('active');
    document.body.style.overflow = 'auto';
  };

  if (modalClose) modalClose.addEventListener('click', closeModal);
  if (modalOverlayBg) modalOverlayBg.addEventListener('click', closeModal);

  // --- THEME MANAGEMENT (LIGHT / DARK) ---
  const btnToggleTheme = document.getElementById('btn-toggle-theme');

  const toggleTheme = () => {
    const isDark = document.documentElement.classList.toggle('dark-theme');
    try {
      localStorage.setItem('listking_theme', isDark ? 'dark' : 'light');
    } catch (e) {
      console.warn('localStorage theme store failed:', e);
    }
    showToast(`Theme switched to ${isDark ? 'Dark' : 'Light'} Mode`);
  };

  if (btnToggleTheme) {
    btnToggleTheme.addEventListener('click', toggleTheme);
  }

  const initTheme = () => {
    try {
      const storedTheme = localStorage.getItem('listking_theme');
      if (storedTheme === 'dark') {
        document.documentElement.classList.add('dark-theme');
      } else {
        document.documentElement.classList.remove('dark-theme');
      }
    } catch (e) {
      console.warn('Theme retrieval failed:', e);
    }
  };
  initTheme();

  // --- ACCOUNT & DATA DELETION ---
  const btnDeleteAccount = document.getElementById('btn-delete-account');

  if (btnDeleteAccount) {
    btnDeleteAccount.addEventListener('click', () => {
      showConfirmDialog({
        title: 'Delete Account & Data',
        message: 'Delete all data? This will permanently erase all saved bills, drafts, active lists, and custom settings from this device.',
        confirmLabel: 'Delete Everything',
        onConfirm: () => {
          try {
            localStorage.removeItem('listking_history');
            localStorage.removeItem('listking_drafts');
            localStorage.removeItem('listking_theme');
            localStorage.removeItem('listking_pro_unlocked');
            localStorage.clear();
          } catch (e) {
            console.warn('localStorage wipe failed:', e);
          }

          document.documentElement.classList.remove('dark-theme');

          draftList = [];
          currentDraftId = null;
          pendingExportReceipt = null;
          activeList = {
            name: 'My Shopping List',
            model: 'shopping',
            items: []
          };
          savedDrafts = [];
          savedListsHistory = [];

          selectModel.value = 'shopping';
          updateFormFieldsForModel('shopping');
          listNameInput.value = 'My Shopping List';
          itemNameInput.value = '';
          val1Input.value = '';
          val2Input.value = '';
          val3Input.value = '1';

          renderDraftList();
          renderDraftsFeed();
          renderHistoryFeed();

          switchStep(1);
          switchView('view-create-list');
          showToast('All app data deleted');
        }
      });
    });
  }

  // --- LEGAL POLICY MODALS ---
  const showPolicyModal = (type) => {
    let title = '';
    let contentHTML = '';

    if (type === 'privacy') {
      title = 'Privacy Policy';
      contentHTML = `
        <div style="max-height: 400px; overflow-y: auto; padding-right: 8px; font-size: 0.85rem; line-height: 1.6; color: var(--text-main);">
          <p style="margin-bottom: 12px;"><strong>Effective Date: August 2, 2026</strong></p>
          <p style="margin-bottom: 12px;">ListKing ("we", "our", or "us") provides a smart grocery shopping list and bill compilation utility. We value your privacy and believe in complete transparency. This Privacy Policy details our data collection practices and compliance policies for launching on the Google Play Store.</p>
          
          <h4 style="margin-top: 16px; margin-bottom: 8px; color: var(--primary);">1. Data Collection &amp; Processing</h4>
          <p style="margin-bottom: 12px;"><strong>Offline Operations:</strong> ListKing operates 100% locally on your device. We do not gather, record, or transmit any personally identifiable information (PII), contact lists, device details, locations, or purchase histories to external servers or databases.</p>
          <p style="margin-bottom: 12px;"><strong>Local Storage:</strong> All your custom checklists, drafts, saved receipts, and settings configurations are processed locally inside your browser/device's sandbox storage (LocalStorage).</p>
          
          <h4 style="margin-top: 16px; margin-bottom: 8px; color: var(--primary);">2. Account Deletion &amp; Data Removal</h4>
          <p style="margin-bottom: 12px;">Google Play Store guidelines mandate that users have full control over their account data. Even though we store data only locally, we have built-in account deletion controls inside the app:</p>
          <ul style="margin-left: 20px; margin-bottom: 12px; list-style-type: disc;">
            <li>Navigate to the <strong>Settings</strong> tab inside the application.</li>
            <li>Locate the <strong>Danger Zone</strong> section.</li>
            <li>Click on the <strong>Delete Account &amp; Data</strong> button.</li>
            <li>This will erase all lists, drafts, preferences, and data blocks from your device's sandboxed storage.</li>
          </ul>
          
          <h4 style="margin-top: 16px; margin-bottom: 8px; color: var(--primary);">3. Third-Party Ads &amp; Services</h4>
          <p style="margin-bottom: 12px;">To support the maintenance and basic usage of ListKing, we may display advertisement banners (such as Google AdMob) or track basic telemetry in the future. These service integrations may request anonymous device advertising identifiers in accordance with their respective compliance policies.</p>
          
          <h4 style="margin-top: 16px; margin-bottom: 8px; color: var(--primary);">4. Contact Support</h4>
          <p style="margin-bottom: 12px;">If you have any questions, compliance concerns, or account queries, feel free to contact our support representative at:</p>
          <p>📨 Email: <a href="mailto:support@listking.app" style="color: var(--primary); text-decoration: none;">support@listking.app</a></p>
        </div>
      `;
    } else if (type === 'terms') {
      title = 'Terms of Service';
      contentHTML = `
        <div style="max-height: 400px; overflow-y: auto; padding-right: 8px; font-size: 0.85rem; line-height: 1.6; color: var(--text-main);">
          <p style="margin-bottom: 12px;"><strong>Effective Date: August 2, 2026</strong></p>
          <p style="margin-bottom: 12px;">Welcome to ListKing! By using our website or downloading our application packaging (listking-android), you agree to be bound by the following Terms of Service.</p>
          
          <h4 style="margin-top: 16px; margin-bottom: 8px; color: var(--primary);">1. Terms of Usage</h4>
          <p style="margin-bottom: 12px;">ListKing provides grocery listing, item unit configuration templates, and active cart purchasing modes for personal, non-commercial use. You agree not to exploit or abuse the utility structures.</p>
          
          <h4 style="margin-top: 16px; margin-bottom: 8px; color: var(--primary);">2. Pricing &amp; Payments</h4>
          <p style="margin-bottom: 12px;"><strong>Free Access:</strong> The basic core functions of list creation, template configuration, and local history viewing are absolutely free of charge.</p>
          <p style="margin-bottom: 12px;"><strong>Premium Upgrades:</strong> We may introduce optional pro tiers or micro-transactions to remove ads, backup lists in the cloud, or download listings as PDFs in the future. Such purchases will be processed through official Google Play billing integrations.</p>
          
          <h4 style="margin-top: 16px; margin-bottom: 8px; color: var(--primary);">3. Disclaimer &amp; Warranties</h4>
          <p style="margin-bottom: 12px;">The service is provided "as is" and "as available". We provide no warranties regarding database preservation or storage backup stability. Cleared device memories or browser refreshes might erase data history, for which we bear no liability.</p>
          
          <h4 style="margin-top: 16px; margin-bottom: 8px; color: var(--primary);">4. Governing Law</h4>
          <p style="margin-bottom: 12px;">These terms shall be governed by, construed, and enforced in accordance with local regulations, without respect to conflict of law principles.</p>
          
          <h4 style="margin-top: 16px; margin-bottom: 8px; color: var(--primary);">5. Changes to Terms</h4>
          <p style="margin-bottom: 12px;">We reserve the right to modify these terms at any time. Your continued usage of ListKing constitutes acceptance of updated terms.</p>
        </div>
      `;
    }

    modalBody.innerHTML = `
      <h3 style="font-family: var(--font-heading); font-size: 1.3rem; margin-bottom: 12px; border-bottom: 1px solid var(--border-light); padding-bottom: 8px;">${title}</h3>
      ${contentHTML}
    `;

    detailsModal.classList.add('active');
    document.body.style.overflow = 'hidden';
  };

  const policyTriggers = document.querySelectorAll('.policy-trigger');
  policyTriggers.forEach(trigger => {
    trigger.addEventListener('click', () => {
      const type = trigger.getAttribute('data-policy');
      showPolicyModal(type);
    });
  });

  // --- ANDROID HARDWARE BACK BUTTON HANDLER ---
  window.handleAndroidBack = () => {
    if (confirmDialogModal && confirmDialogModal.classList.contains('active')) {
      closeConfirmDialog();
      return true;
    }
    if (exportFormatSheet && exportFormatSheet.classList.contains('active')) {
      closeExportFormatSheet();
      return true;
    }
    if (detailsModal && detailsModal.classList.contains('active')) {
      closeModal();
      return true;
    }
    if (addItemCard && addItemCard.classList.contains('docked-keyboard-bar')) {
      undockQuickEntryBar(true);
      return true;
    }
    const createView = document.getElementById('view-create-list');
    const step2 = document.getElementById('create-step-2');
    const step3 = document.getElementById('create-step-3');
    if (createView && createView.classList.contains('active')) {
      if (step3 && step3.classList.contains('active')) {
        switchStep(2);
        return true;
      }
      if (step2 && step2.classList.contains('active')) {
        switchStep(1);
        return true;
      }
    }
    return false;
  };

  // --- INIT BOOT ---
  updateFormFieldsForModel('shopping');
  loadDraftsLocal();
  loadHistoryLocal();
});
