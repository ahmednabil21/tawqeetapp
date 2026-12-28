(function () {
  function b64urlToBytes(value) {
    const padded = String(value).replace(/-/g, '+').replace(/_/g, '/');
    const binary = atob(padded + '='.repeat((4 - (padded.length % 4)) % 4));
    return Uint8Array.from(binary, function (c) {
      return c.charCodeAt(0);
    });
  }

  function bytesToB64url(buffer) {
    const bytes = new Uint8Array(buffer);
    let binary = '';
    bytes.forEach(function (b) {
      binary += String.fromCharCode(b);
    });
    return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
  }

  function reviveCredential(credential) {
    return Object.assign({}, credential, {
      type: credential.type || 'public-key',
      id: b64urlToBytes(credential.id),
      transports: credential.transports && credential.transports.length
        ? credential.transports
        : ['internal'],
    });
  }

  function reviveCreateOptions(publicKey) {
    return Object.assign({}, publicKey, {
      challenge: b64urlToBytes(publicKey.challenge),
      user: Object.assign({}, publicKey.user, {
        id: b64urlToBytes(publicKey.user.id),
      }),
      excludeCredentials: (publicKey.excludeCredentials || []).map(reviveCredential),
      hints: ['client-device'],
      authenticatorSelection: Object.assign(
        {
          authenticatorAttachment: 'platform',
          residentKey: 'required',
          userVerification: 'required',
        },
        publicKey.authenticatorSelection || {}
      ),
    });
  }

  function reviveGetOptions(publicKey) {
    return Object.assign({}, publicKey, {
      challenge: b64urlToBytes(publicKey.challenge),
      rpId: publicKey.rpId,
      userVerification: publicKey.userVerification || 'required',
      allowCredentials: (publicKey.allowCredentials || []).map(reviveCredential),
      hints: ['client-device'],
    });
  }

  function serializeCreate(credential) {
    const transports =
      credential.response.getTransports && credential.response.getTransports();
    return {
      id: credential.id,
      rawId: bytesToB64url(credential.rawId),
      type: credential.type,
      response: {
        clientDataJSON: bytesToB64url(credential.response.clientDataJSON),
        attestationObject: bytesToB64url(credential.response.attestationObject),
        transports: transports && transports.length ? transports : ['internal'],
      },
    };
  }

  function serializeGet(assertion) {
    const userHandle = assertion.response.userHandle;
    return {
      id: assertion.id,
      rawId: bytesToB64url(assertion.rawId),
      type: assertion.type,
      response: {
        clientDataJSON: bytesToB64url(assertion.response.clientDataJSON),
        authenticatorData: bytesToB64url(assertion.response.authenticatorData),
        signature: bytesToB64url(assertion.response.signature),
        userHandle: userHandle ? bytesToB64url(userHandle) : null,
      },
    };
  }

  function mapDomError(error) {
    const name = error && error.name ? error.name : '';
    if (name === 'NotAllowedError' || name === 'AbortError') {
      return { code: 'BIOMETRIC_CANCELED', message: error.message || name };
    }
    if (name === 'NotSupportedError' || name === 'InvalidStateError') {
      return { code: 'WEBAUTHN_UNSUPPORTED', message: error.message || name };
    }
    if (name === 'SecurityError') {
      return {
        code: 'WEBAUTHN_RPID_MISMATCH',
        message: error.message || 'Passkey rpId does not match this page host',
      };
    }
    return {
      code: 'WEBAUTHN_FAILED',
      message: (error && error.message) || 'WebAuthn request failed',
    };
  }

  window.tawqeetWebAuthn = {
    isSupported: function () {
      return !!(window.PublicKeyCredential && navigator.credentials);
    },
    create: async function (publicKey) {
      try {
        const credential = await navigator.credentials.create({
          publicKey: reviveCreateOptions(publicKey),
        });
        if (!credential) {
          throw { code: 'BIOMETRIC_CANCELED', message: 'Passkey creation was canceled' };
        }
        return serializeCreate(credential);
      } catch (error) {
        if (error && error.code) throw error;
        throw mapDomError(error);
      }
    },
    getCredential: async function (publicKey) {
      try {
        const assertion = await navigator.credentials.get({
          publicKey: reviveGetOptions(publicKey),
        });
        if (!assertion) {
          throw { code: 'BIOMETRIC_CANCELED', message: 'Passkey verification was canceled' };
        }
        return serializeGet(assertion);
      } catch (error) {
        if (error && error.code) throw error;
        throw mapDomError(error);
      }
    },
    deviceInfo: function () {
      const ua = navigator.userAgent || '';
      let osVersion = '';
      const ios = ua.match(/OS (\d+[._]\d+(?:[._]\d+)?)/);
      const android = ua.match(/Android (\d+(?:\.\d+)?)/);
      if (ios) osVersion = ios[1].replace(/_/g, '.');
      else if (android) osVersion = android[1];
      const isIphone = /iPhone|iPad|iPod/.test(ua);
      return {
        platform: 'Web',
        deviceModel: isIphone ? 'iPhone' : navigator.platform || 'Web',
        osVersion: osVersion,
        userAgent: ua,
      };
    },
  };
})();
