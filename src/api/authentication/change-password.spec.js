import { test, expect } from '@playwright/test';
import { authUsers, getUser } from '../../data/auth-test-data.js';
import {
  apiUrl,
  loginAndGetToken,
  changePassword,
} from '../../helpers/auth-helpers.js';

const roles = Object.keys(authUsers);

test.describe('Change Password API', () => {



  test('should reject incorrect current password', async ({ request }) => {
    const user = getUser('head');
    const { token } = await loginAndGetToken(request, user);


    const response = await changePassword(
      request,
      token,
      'WrongCurrentPassword@123',
      user.newPassword
    );

    const result = await response.json();
    console.log(result)

    
    expect(response.status()).toBe(400); // the wiz should return the error response as 400 and the message should be 
    // the current password is incorrect password but it is returning the SERVER-001 with message @message "Internal server error"

    
  });

  const invalidPasswords = [
    'short',
    'lowercase123!',
    'UPPERCASE123!',
    'NoDigits!!',
    'NoSpecial123',
  ];

  for (const password of invalidPasswords) {
    test(`should reject invalid new password: ${password}`, async ({ request }) => {
      const user = getUser('head');
      const { token } = await loginAndGetToken(request, user);

      const response = await changePassword(
        request,
        token,
        user.password,
        password
      );

      expect(response.status()).toBe(400);
    });
  }

  test('should reject missing new password', async ({ request }) => {
    const user = getUser('head');
    const { token } = await loginAndGetToken(request, user);

    const response = await request.put(apiUrl('/auth/password'), {
      headers: {
        Authorization: `Bearer ${token}`,
      },
      data: {
        current_password: user.password,
      },
    });

    expect(response.status()).toBe(400);
  });

  test('should reject invalid token', async ({ request }) => {
    const response = await request.put(apiUrl('/auth/password'), {
      headers: {
        Authorization: 'Bearer invalid-token',
      },
      data: {
        current_password: 'OldPassword@123',
        new_password: 'NewPassword@123!',
      },
    });

    expect(response.status()).toBe(401);
  });

  // Successful changes are intentionally last because they mutate credentials.
  for (const role of roles) {
    test(`${role} - should change password and login with new password`, async ({ request }) => {
      const user = getUser(role);

      const { token } = await loginAndGetToken(request, user);

      const response = await changePassword(
        request,
        token,
        user.password,
        user.newPassword
      );

      expect(response.status()).toBe(200);

      const result = await response.json();
      console.log(result); 

      expect(result.status).toBe(0);
      expect(result.message).toBe('Password changed');
      expect(result.body.must_change_pwd).toBe(false);

      // Verify that the new password works.
      const loginResponse = await request.post(apiUrl('/auth/login'), {
        data: {
          iid: user.iid,
          uid: user.uid,
          password: user.newPassword,
          role: user.role,
        },
      });

      expect(loginResponse.status()).toBe(200);

      const loginResult = await loginResponse.json();

      expect(loginResult.status).toBe(0);
      expect(loginResult.body.token).toBeTruthy();

      // change the password again back to the original password so that password cannot be disturbed
      const reChangePasswordResponse = await changePassword(request , loginResult.body.token , user.newPassword , user.password); 

      expect(response.status()).toBe(200); 
      const rechangedPasswordResult = await reChangePasswordResponse.json();
      console.log(rechangedPasswordResult)
      expect(rechangedPasswordResult.status).toBe(0); 
      expect(rechangedPasswordResult.message).toBe('Password changed');
      expect(result.body.must_change_pwd).toBe(false);

    });
  }

});