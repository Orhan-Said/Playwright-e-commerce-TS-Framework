// The `test` every spec imports. It adds page objects, API clients, a
// database reader and a freshly registered shopper as fixtures.
import { test as base } from '@playwright/test';
import type { UserData } from '@datatypes/CustomDataTypes';
import { USER_TYPE } from '@datatypes/enums';
import { AccountPage } from '@pages/AccountPage';
import { CartPage } from '@pages/CartPage';
import { CheckoutPage } from '@pages/CheckoutPage';
import { HomePage } from '@pages/HomePage';
import { LoginPage } from '@pages/LoginPage';
import { OrderConfirmationPage } from '@pages/OrderConfirmationPage';
import { PaymentPage } from '@pages/PaymentPage';
import { ProductPage } from '@pages/ProductPage';
import { SearchPage } from '@pages/SearchPage';
import { getUserData } from '@testdata/UsersAndCCards';
import { GraphQLClient } from './ApiHelpers/GraphQLHelper';
import { RestClient } from './ApiHelpers/RESTHelper';
import { ShopApi } from './ApiHelpers/ShopApi';
import { DBHelper } from './DBHelper';

export interface Shopper {
  readonly user: UserData;
  readonly token: string;
}

interface TestFixtures {
  onHomePage: HomePage;
  onSearchPage: SearchPage;
  onProductPage: ProductPage;
  onCartPage: CartPage;
  onCheckoutPage: CheckoutPage;
  onPaymentPage: PaymentPage;
  onOrderConfirmationPage: OrderConfirmationPage;
  onLoginPage: LoginPage;
  onAccountPage: AccountPage;
  /** REST client on this test's APIRequestContext (`request` fixture). */
  rest: RestClient;
  /** GraphQL client on the same APIRequestContext. */
  graphql: GraphQLClient;
  /** Shop actions for test setup, on the same APIRequestContext. */
  shopApi: ShopApi;
  /** A new Faker person, registered through the API for this test only. */
  shopper: Shopper;
}

interface WorkerFixtures {
  /** One read-only database connection per worker. */
  db: DBHelper;
}

const test = base.extend<TestFixtures, WorkerFixtures>({
  onHomePage: async ({ page, context }, use) => use(new HomePage(page, context)),
  onSearchPage: async ({ page, context }, use) =>
    use(new SearchPage(page, context)),
  onProductPage: async ({ page, context }, use) =>
    use(new ProductPage(page, context)),
  onCartPage: async ({ page, context }, use) => use(new CartPage(page, context)),
  onCheckoutPage: async ({ page, context }, use) =>
    use(new CheckoutPage(page, context)),
  onPaymentPage: async ({ page, context }, use) =>
    use(new PaymentPage(page, context)),
  onOrderConfirmationPage: async ({ page, context }, use) =>
    use(new OrderConfirmationPage(page, context)),
  onLoginPage: async ({ page, context }, use) =>
    use(new LoginPage(page, context)),
  onAccountPage: async ({ page, context }, use) =>
    use(new AccountPage(page, context)),

  rest: async ({ request }, use) => use(new RestClient(request)),
  graphql: async ({ request }, use) => use(new GraphQLClient(request)),
  shopApi: async ({ rest }, use) => use(new ShopApi(rest)),

  shopper: async ({ shopApi }, use) => {
    const type =
      Math.random() < 0.5 ? USER_TYPE.randomFemaleUser : USER_TYPE.randomMaleUser;
    const user = getUserData(type);
    const { token } = await shopApi.register(user);
    await use({ user, token });
  },

  db: [
    // Playwright needs the empty pattern for a fixture with no dependencies.
    // eslint-disable-next-line no-empty-pattern
    async ({}, use) => {
      const db = new DBHelper();
      await use(db);
      db.close();
    },
    { scope: 'worker' }
  ]
});

export default test;
export { expect } from '@playwright/test';
