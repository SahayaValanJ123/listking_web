document.addEventListener('DOMContentLoaded', () => {

  // --- STATE ---
  let draftList = [];
  let activeList = {
    name: 'My Shopping List',
    model: 'shopping',
    items: [] // { id, name, val1, val2, qty, bought: false, actualPrice: '' }
  };
  let savedListsHistory = [];

  // --- DOM ELEMENTS ---
  // Navigation
  const navTabs = document.querySelectorAll('.nav-tab-btn');
  const appViews = document.querySelectorAll('.app-view');

  // Step 1: List Builder
  const selectModel = document.getElementById('list-model-select');
  const listNameInput = document.getElementById('list-name-input');
  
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
  const btnFinishReceipt = document.getElementById('btn-finish-receipt');

  // Saved Lists View
  const savedListsFeed = document.getElementById('saved-lists-feed');
  const btnClearHistory = document.getElementById('btn-clear-history');

  // Explore Templates View
  const modelCards = document.querySelectorAll('.model-card');

  // Lightbox Modal
  const detailsModal = document.getElementById('bill-details-modal');
  const modalClose = document.getElementById('btn-close-modal');
  const modalBody = document.getElementById('bill-modal-body');
  const modalOverlayBg = document.getElementById('modal-overlay-bg');


  // --- VIEW ROUTING ---
  const switchView = (targetViewId) => {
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
  };

  navTabs.forEach(tab => {
    tab.addEventListener('click', () => {
      const viewId = tab.getAttribute('data-view');
      switchView(viewId);
    });
  });


  // --- STEP WIZARD ROUTING ---
  const switchStep = (stepNumber) => {
    const stepContainers = document.querySelectorAll('.step-container');
    stepContainers.forEach(container => {
      if (container.getAttribute('id') === `create-step-${stepNumber}`) {
        container.classList.add('active');
      } else {
        container.classList.remove('active');
      }
    });
  };


  // --- MODEL/TEMPLATE DEFINITIONS & TRANSITIONS ---
  const modelConfigs = {
    shopping: {
      box1: { label: 'Weight (kg/g)', placeholder: 'e.g. 1 kg, 500g', type: 'text' },
      box2: { label: 'Est. Price (₹)', placeholder: 'e.g. 100', type: 'number' },
      box3: { label: 'Quantity (Qty)', placeholder: 'e.g. 1', type: 'number' }
    },
    electronics: {
      box1: { label: 'Length (meters)', placeholder: 'e.g. 5m, 10m', type: 'text' },
      box2: { label: 'Size (inch)', placeholder: 'e.g. 15 inch', type: 'text' },
      box3: { label: 'Quantity (Qty)', placeholder: 'e.g. 1', type: 'number' }
    },
    paints: {
      box1: { label: 'Volume (litre)', placeholder: 'e.g. 4L, 10L', type: 'text' },
      box2: { label: 'Est. Price (₹)', placeholder: 'e.g. 650', type: 'number' },
      box3: { label: 'Quantity (Qty)', placeholder: 'e.g. 1', type: 'number' }
    },
    restaurant: {
      box1: { label: 'Table / Room', placeholder: 'e.g. Table 4', type: 'text' },
      box2: { label: 'Est. Price (₹)', placeholder: 'e.g. 350', type: 'number' },
      box3: { label: 'Quantity (Qty)', placeholder: 'e.g. 2', type: 'number' }
    }
  };

  const updateFormFieldsForModel = (modelKey) => {
    const config = modelConfigs[modelKey];
    if (!config) return;

    lblBox1.textContent = config.box1.label;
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
  };

  selectModel.addEventListener('change', () => {
    updateFormFieldsForModel(selectModel.value);
  });


  // --- STEP 1: DRAFT LIST BUILDER ---
  const renderDraftList = () => {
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
      
      // Formatting visual tags
      let specHTML = '';
      const currentModel = selectModel.value;
      
      if (item.val1) specHTML += `<span>${modelConfigs[currentModel].box1.label.split(' ')[0]}: ${item.val1}</span>`;
      if (item.val2) specHTML += `<span>${modelConfigs[currentModel].box2.label.split(' ')[0]}: ${item.val2}</span>`;
      if (item.qty) specHTML += `<span>Qty: ${item.qty}</span>`;

      li.innerHTML = `
        <div class="draft-item-info">
          <h4>${item.name}</h4>
          <div class="draft-item-specs">
            ${specHTML}
          </div>
        </div>
        <button class="btn-delete-item" data-index="${index}" aria-label="Delete item">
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
        const index = parseInt(btn.getAttribute('data-index'));
        draftList.splice(index, 1);
        renderDraftList();
      });
    });
  };

  btnAddItem.addEventListener('click', () => {
    const name = itemNameInput.value.trim();
    if (!name) {
      alert("Please enter an item name.");
      itemNameInput.focus();
      return;
    }

    const val1 = val1Input.value.trim();
    const val2 = val2Input.value.trim();
    const qty = parseInt(val3Input.value) || 1;

    draftList.push({
      name: name,
      val1: val1,
      val2: val2,
      qty: qty
    });

    // Clear inputs
    itemNameInput.value = '';
    val1Input.value = '';
    val2Input.value = '';
    val3Input.value = '1';
    itemNameInput.focus();

    renderDraftList();
  });

  // Proceed to Step 2 (Buy Mode)
  btnProceedToBuy.addEventListener('click', () => {
    if (draftList.length === 0) return;

    activeList = {
      name: listNameInput.value.trim() || 'My Shopping List',
      model: selectModel.value,
      items: draftList.map(item => {
        // Est. Price can pre-populate actualPrice input if template supports price
        let initialPrice = '';
        if (activeList.model !== 'electronics' && item.val2) {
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

    // Update active buying UI labels
    activeListTitle.textContent = activeList.name;
    const badgeNames = {
      shopping: 'Departmental Store',
      electronics: 'Electronics & Hardware',
      paints: 'Paints & volume',
      restaurant: 'Restaurant Dining'
    };
    activeListModelBadge.textContent = badgeNames[activeList.model] || 'Shopping';

    renderPurchaseChecklist();
    switchStep(2);
  });


  // --- STEP 2: ACTIVE PURCHASING MODE ---
  const renderPurchaseChecklist = () => {
    purchaseListContainer.innerHTML = '';

    activeList.items.forEach(item => {
      const li = document.createElement('li');
      li.className = `purchase-item-row ${item.bought ? 'bought' : ''}`;
      
      // Formatting Specs details
      let detailsText = '';
      if (item.val1) detailsText += `${item.val1}`;
      if (item.qty) detailsText += detailsText ? ` x ${item.qty} Qty` : `${item.qty} Qty`;

      // Hide or disable price box unless template uses price
      const hasPriceColumn = activeList.model !== 'electronics';
      const priceInputHTML = hasPriceColumn ? `
        <div class="purchase-price-input-group">
          <label>₹</label>
          <input type="number" class="price-box-input" value="${item.actualPrice}" placeholder="Price" min="0" data-id="${item.id}">
        </div>
      ` : '';

      li.innerHTML = `
        <div class="checkbox-wrapper" data-id="${item.id}">
          <div class="custom-checkbox">✓</div>
          <div>
            <span class="item-buy-name">${item.name}</span>
            <span class="item-buy-spec">${detailsText}</span>
          </div>
        </div>
        ${priceInputHTML}
      `;

      purchaseListContainer.appendChild(li);
    });

    // Checkbox toggles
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

    // Price updates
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
    if (confirm("Are you sure you want to cancel buying? Your checklist will return to Step 1.")) {
      switchStep(1);
    }
  });

  // Proceed to Step 3 (Generate Bill)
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
      receiptTotalPrice.textContent = '₹0.00';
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
          <strong style="display:block">${item.name}</strong>
        </td>
        <td class="text-right receipt-item-details">${detailsHTML}</td>
        <td class="text-right" style="font-weight: 600">${priceDisplay}</td>
      `;

      receiptTableBody.appendChild(tr);
    });

    receiptTotalPrice.textContent = activeList.model !== 'electronics' ? `₹${totalPrice.toFixed(2)}` : '—';
  };

  // Finish receipt, save to local history, return to home
  btnFinishReceipt.addEventListener('click', () => {
    const boughtItems = activeList.items.filter(i => i.bought);
    let totalPrice = 0;
    if (activeList.model !== 'electronics') {
      totalPrice = boughtItems.reduce((acc, i) => acc + (parseFloat(i.actualPrice) || 0), 0);
    }

    // Save list item summaries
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

    // Reset wizard
    draftList = [];
    renderDraftList();
    listNameInput.value = 'My Shopping List';
    
    switchStep(1);
    switchView('view-saved-lists'); // Send them to their saved list summary!
  });


  // --- VIEW 2: SAVED LISTS & BILL HISTORY ---
  const saveHistoryLocal = () => {
    try {
      localStorage.setItem('listking_history', JSON.stringify(savedListsHistory));
    } catch (e) {
      console.warn("localStorage setItem is disabled:", e);
    }
  };

  const loadHistoryLocal = () => {
    try {
      const saved = localStorage.getItem('listking_history');
      if (saved) {
        savedListsHistory = JSON.parse(saved);
        renderHistoryFeed();
      }
    } catch (e) {
      console.warn("localStorage getItem is disabled:", e);
    }
  };

  const renderHistoryFeed = () => {
    if (savedListsHistory.length === 0) {
      savedListsFeed.innerHTML = `
        <div class="empty-saved-state">
          <p>No saved lists or receipts found.</p>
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
      
      const badgeNames = {
        shopping: 'Groceries',
        electronics: 'Electronics',
        paints: 'Paints',
        restaurant: 'Dining'
      };
      
      const categoryLabel = badgeNames[record.model] || 'Shopping';
      const hasPrice = record.model !== 'electronics';
      const priceText = hasPrice ? `₹${record.totalAmount.toFixed(2)}` : 'Completed';

      card.innerHTML = `
        <div class="bill-history-info">
          <h3>${record.name}</h3>
          <div class="bill-history-meta">
            <span>${categoryLabel}</span>
            <span>${dateText}</span>
            <span>Bought ${record.totalBoughtCount}/${record.totalItemsCount}</span>
          </div>
        </div>
        <div class="bill-history-totals">
          <span class="bill-amount-tag">${priceText}</span>
          <span class="view-bill-btn">View Receipt</span>
        </div>
      `;

      card.addEventListener('click', () => {
        showReceiptDetailsModal(record);
      });

      savedListsFeed.appendChild(card);
    });
  };

  btnClearHistory.addEventListener('click', () => {
    if (confirm("Clear all bill history? This action cannot be undone.")) {
      savedListsHistory = [];
      saveHistoryLocal();
      renderHistoryFeed();
    }
  });


  // --- VIEW 3: TEMPLATE EXPLORER ---
  modelCards.forEach(card => {
    const trigger = card.querySelector('.use-model-trigger');
    
    const startWithTemplate = () => {
      const templateKey = card.getAttribute('data-template');
      
      // Update Step 1 Form
      selectModel.value = templateKey;
      updateFormFieldsForModel(templateKey);
      
      const friendlyTitles = {
        shopping: 'Grocery Rations',
        electronics: 'Electrical Hardware',
        paints: 'Wall Paints List',
        restaurant: 'Group Menu Order'
      };
      listNameInput.value = friendlyTitles[templateKey] || 'My Shopping List';
      
      // Clear draft list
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
      <h3>${record.name}</h3>
      <p style="font-size: 0.75rem; color: var(--text-muted); margin-bottom: 16px;">
        📅 Date: ${dateText} &nbsp;&bull;&nbsp; Type: ${record.model.toUpperCase()}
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
              <tr style="border-bottom: 1px solid rgba(255,255,255,0.02); font-size: 0.85rem;">
                <td style="padding: 10px 0; ${strikeText}">${item.name}</td>
                <td style="padding: 10px 0; text-align: right; color: var(--text-muted);">${specText}</td>
                <td style="padding: 10px 0; text-align: right; font-weight: 600; ${strikeText}">${priceDisp}</td>
              </tr>
            `;
          }).join('')}
        </tbody>
      </table>
      
      <div style="border-top: 1.5px dashed var(--border-light); padding-top: 16px; display: flex; justify-content: space-between; font-family: var(--font-heading); font-size: 1.25rem; font-weight: 800;">
        <span>Total Amount</span>
        <span style="color: var(--success);">${amountVal}</span>
      </div>
    `;

    detailsModal.classList.add('active');
    document.body.style.overflow = 'hidden';
  };

  const closeModal = () => {
    detailsModal.classList.remove('active');
    document.body.style.overflow = 'auto';
  };

  if (modalClose) modalClose.addEventListener('click', closeModal);
  if (modalOverlayBg) modalOverlayBg.addEventListener('click', closeModal);


  // --- INIT BOOT ---
  updateFormFieldsForModel('shopping');
  loadHistoryLocal();

});
