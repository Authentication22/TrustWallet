/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';

interface SimulatedQRProps {
  value: string;
  size?: number;
}

export default function SimulatedQR({ value, size = 180 }: SimulatedQRProps) {
  const [qrImageUrl, setQrImageUrl] = useState<string>('');

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(value, {
      width: size,
      margin: 1,
      color: {
        dark: '#0f172a', // Deep slate color
        light: '#ffffff',
      },
    })
      .then((url) => {
        if (active) {
          setQrImageUrl(url);
        }
      })
      .catch((err) => {
        console.error('Failed to generate QR Code:', err);
      });

    return () => {
      active = false;
    };
  }, [value, size]);

  return (
    <div className="bg-white p-3 rounded-2xl shadow-md inline-block border border-gray-100 flex items-center justify-center" style={{ width: size + 24, height: size + 24 }}>
      {qrImageUrl ? (
        <img
          src={qrImageUrl}
          alt="Deposit QR Code"
          width={size}
          height={size}
          className="mx-auto rounded-lg"
          referrerPolicy="no-referrer"
        />
      ) : (
        <div style={{ width: size, height: size }} className="bg-gray-50 flex items-center justify-center text-xs text-gray-400">
          Generating...
        </div>
      )}
    </div>
  );
}
