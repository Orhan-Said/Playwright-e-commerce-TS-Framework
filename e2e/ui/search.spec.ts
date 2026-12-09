import test from '@helpers/BaseTest';
import { PRODUCTS, SHOES_BY_DEFAULT_ORDER } from '@testdata/Products';

test.describe('Search and listings', () => {
  test('Verify search page header has matching text', async ({
    onHomePage,
    onSearchPage
  }) => {
    await onHomePage.navigateToHomePage();
    await onHomePage.inHeader.clickOnSearchIcon();
    await onHomePage.inHeader.setValueToSearchInputField('shoes');
    await onSearchPage.assertUrl();
    await onSearchPage.assertHeadingValue('Search results for "shoes"');
    await onSearchPage.assertTitle('shoes');
  });

  test('pages through six results, four per page', async ({ onSearchPage }) => {
    await onSearchPage.navigateToSearchPage('shoes');
    await onSearchPage.assertProductCount(6);
    await onSearchPage.assertProductNames(SHOES_BY_DEFAULT_ORDER.slice(0, 4));
    await onSearchPage.assertCurrentPage(1);

    await onSearchPage.clickOnProductPaginationButtonByValue(2);
    await onSearchPage.assertProductNames(SHOES_BY_DEFAULT_ORDER.slice(4));
    await onSearchPage.assertCurrentPage(2);

    await onSearchPage.clickOnProductPaginationButtonByIndex(0);
    await onSearchPage.assertCurrentPage(1);
  });

  test('sorts by price, then flips the direction', async ({ onSearchPage }) => {
    await onSearchPage.navigateToSearchPage('shoes');
    await onSearchPage.sortItems('Price');
    await onSearchPage.assertProductNames([
      'Canvas Low Top Shoes',
      'Slip-On Boat Shoes',
      'Court Classic Shoes',
      'Trail Runner Shoes'
    ]);
    await onSearchPage.clickOnSortDirectionArrowIcon();
    await onSearchPage.assertProductNames([
      'Leather Derby Shoes',
      'Knit Running Shoes',
      'Trail Runner Shoes',
      'Court Classic Shoes'
    ]);
  });

  test('says so when nothing matches', async ({ onHomePage, onSearchPage }) => {
    await onHomePage.navigateToHomePage();
    await onHomePage.inHeader.searchFor('umbrella');
    await onSearchPage.assertProductCount(0);
    await onSearchPage.assertNoResults();
  });

  test('a category link lists that category', async ({
    onHomePage,
    onSearchPage
  }) => {
    await onHomePage.navigateToHomePage();
    await onHomePage.inHeader.clickOnMenPLPLink();
    await onSearchPage.assertHeadingValue('Men');
    await onSearchPage.assertBreadCrumbsHasText('Men');
    await onSearchPage.assertProductCount(6);
  });

  test('the close button hides the search box', async ({ onHomePage }) => {
    await onHomePage.navigateToHomePage();
    await onHomePage.inHeader.clickOnSearchIcon();
    await onHomePage.inHeader.clickOnSearchModalCloseIcon();
    await onHomePage.inHeader.assertSearchBoxHidden();
  });

  test('opens a result by its position', async ({
    onSearchPage,
    onProductPage
  }) => {
    await onSearchPage.navigateToSearchPage('shoes');
    await onSearchPage.clickOnSearchResultItemByIndex(0);
    await onProductPage.assertProduct(
      PRODUCTS.trailRunner.name,
      PRODUCTS.trailRunner.price
    );
  });
});
