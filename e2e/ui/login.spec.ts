import test from '@helpers/BaseTest';
import { USER_TYPE } from '@datatypes/enums';
import { getUserData } from '@testdata/UsersAndCCards';

test.describe('Sign in', () => {
  test('the account page sends a guest to sign in, then back', async ({
    onAccountPage,
    onLoginPage
  }) => {
    const shopper = getUserData(USER_TYPE.testUser);
    await onAccountPage.navigateToAccountPage();
    await onLoginPage.assertUrl();
    await onLoginPage.assertTitle();

    await onLoginPage.login(shopper.email, shopper.password);
    await onAccountPage.assertUrl();
    await onAccountPage.assertSignedInAs(shopper.email);
    await onAccountPage.inHeader.assertSignedIn();
  });

  test('a wrong password shows an error and stays signed out', async ({
    onLoginPage
  }) => {
    const shopper = getUserData(USER_TYPE.testUser);
    await onLoginPage.navigateToLoginPage();
    await onLoginPage.login(shopper.email, 'not-the-password');
    await onLoginPage.assertErrorMessage('Email or password is incorrect');
    await onLoginPage.assertUrl();
    await onLoginPage.inHeader.assertSignedOut();
  });

  test('signing out ends the session', async ({
    shopper,
    onLoginPage,
    onAccountPage
  }) => {
    await onLoginPage.navigateToLoginPage();
    await onLoginPage.login(shopper.user.email, shopper.user.password);
    await onAccountPage.signOut();
    await onAccountPage.assertStatusMessage('You are signed out');
    await onAccountPage.inHeader.assertSignedOut();

    await onAccountPage.navigateToAccountPage();
    await onLoginPage.assertUrl();
  });
});
