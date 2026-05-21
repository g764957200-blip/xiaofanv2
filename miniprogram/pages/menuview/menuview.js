// @ts-nocheck
var model = require('./menuview-model.js');
var { syncView } = require('./menuview-sync.js');

Page({
  data: {
    hasMenu: false,
    restaurantName: '',
    languageLabel: '',
    categories: [],
    itemCount: 0,
    favoriteCount: 0,
    filterMode: 'all',
    categoryId: null,
    categoryChips: [],
    showCategoryChips: false,
    emptyFilter: false,
    showEditPanel: false,
    editItemId: '',
    editPrimary: '',
    editSecondary: '',
    editPrice: '',
    editShowSecondary: false,
  },

  _menu: null,

  _refresh: function () {
    var view = syncView(this._menu, {
      filterMode: this.data.filterMode,
      categoryId: this.data.categoryId,
    });
    this.setData(view);
  },

  onLoad: function () {
    this._menu = model.loadMenu();
    this._refresh();
  },

  onShow: function () {
    this._menu = model.loadMenu();
    this._refresh();
  },

  onFilterAll: function () {
    this.setData({ filterMode: 'all', categoryId: null }, this._refresh.bind(this));
  },

  onFilterFavorites: function () {
    this.setData({ filterMode: 'favorites', categoryId: null }, this._refresh.bind(this));
  },

  onFilterCategory: function () {
    var first =
      this._menu && this._menu.categories && this._menu.categories[0]
        ? this._menu.categories[0].id
        : null;
    this.setData(
      { filterMode: 'category', categoryId: first },
      this._refresh.bind(this)
    );
  },

  onSelectCategory: function (e) {
    this.setData(
      { categoryId: e.currentTarget.dataset.id },
      this._refresh.bind(this)
    );
  },

  onToggleFavorite: function (e) {
    if (!this._menu) {
      return;
    }
    this._menu = model.toggleFavorite(this._menu, e.currentTarget.dataset.id);
    model.saveMenu(this._menu);
    this._refresh();
  },

  onEditDish: function (e) {
    var item = model.findItem(this._menu, e.currentTarget.dataset.id);
    if (!item) {
      return;
    }
    this.setData({
      showEditPanel: true,
      editItemId: item.id,
      editPrimary: item.primaryLabel || '',
      editSecondary: item.secondaryLabel || '',
      editPrice: item.price || '',
      editShowSecondary: item.displayMode === 'bilingual',
    });
  },

  onCancelEdit: function () {
    this.setData({ showEditPanel: false });
  },

  onEditPrimaryInput: function (e) {
    this.setData({ editPrimary: e.detail.value });
  },

  onEditSecondaryInput: function (e) {
    this.setData({ editSecondary: e.detail.value });
  },

  onEditPriceInput: function (e) {
    this.setData({ editPrice: e.detail.value });
  },

  onSaveEdit: function () {
    if (!this._menu || !this.data.editItemId) {
      return;
    }
    this._menu = model.updateItem(this._menu, this.data.editItemId, {
      primaryLabel: this.data.editPrimary,
      secondaryLabel: this.data.editSecondary,
      price: this.data.editPrice,
    });
    model.saveMenu(this._menu);
    this.setData({ showEditPanel: false });
    this._refresh();
  },

  onAddDish: function () {
    var self = this;
    if (!this._menu) {
      return;
    }
    wx.showModal({
      title: '手动添加菜品',
      editable: true,
      placeholderText: '菜名（原文或中文）',
      success: function (res) {
        if (!res.confirm || !res.content) {
          return;
        }
        self._menu = model.addManualItem(self._menu, {
          primaryLabel: res.content,
          price: '',
          category: '其他',
        });
        model.saveMenu(self._menu);
        self._refresh();
      },
    });
  },

  onBackHome: function () {
    wx.navigateBack({
      fail: function () {
        wx.redirectTo({ url: '/pages/index/index' });
      },
    });
  },
});
