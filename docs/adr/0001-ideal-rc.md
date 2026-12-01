# 0001　無負荷の直列 RC 回路

採用。理想電圧源から R を通して C を駆動し、C の両端を出力とする。負荷電流、ESR、浮遊容量はモデルに含めない。

初期電圧 V₀ とステップ後の一定入力 Vs を独立に指定する。t ≥ 0 で Vc(t) = Vs + (V₀ − Vs) exp(−t/τ)、τ = RC。τ 後に残る電圧差は初めの差の 1/e になる。初期差がゼロなら電圧を一定とし、進捗率は表示しない。基礎式の参照先は [OpenStax University Physics Vol. 2 §10.5](https://openstax.org/books/university-physics-volume-2/pages/10-5-rc-circuits)。

正弦波の定常応答は H(f) = 1/(1 + j f/fc)、fc = 1/(2πτ)。振幅利得の dB 表示には 20 log₁₀|H| を用いる。fc で振幅は 1/√2 倍になる。コンデンサの周波数特性については [TU Delft Electronics §3](https://interactivetextbooks.tudelft.nl/electronics-and-instrumentation-for-non-electrical-engineers/content/3_capacitor.html) を参照。

入力の単位を Ω と F にそろえて範囲を検査し、同じモデルから数値と曲線を求める。表示用の丸めは計算の後に行う。
