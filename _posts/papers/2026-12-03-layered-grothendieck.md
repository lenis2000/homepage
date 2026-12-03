---
layout: post
title: 'Asymptotics of principal evaluations of $\beta$-Grothendieck polynomials at layered permutations'
hexagon: 2612.00311
coauthors:
  - name: Greta Panova
    web: https://sites.google.com/usc.edu/gpanova/home?authuser=0
  - name: Leonid Petrov
ai-models:
  - Claude Opus 5.5
  - Claude Fable 5.1
  - Claude Fable 5.2
  - ChatGPT 6 Pro
  - GPT-6.2 Astra
comments: false
categories: blog math ai-generated
show-date: true
pdf: A1-layered-grothendieck.pdf
pages: 41
cv-number: 1
published: true
---

We study the asymptotics of the principal specializations $\Upsilon_w(\beta)=\mathfrak{G}^{\beta}_w(1,\ldots,1)$ of the Grothendieck polynomials with a general parameter $\beta>-1$ at layered permutations $w$. The special case $\beta=0$ corresponds to Schubert polynomials. These specializations factor over the blocks of $w$: a block of size $n$ preceded by $k$ entries contributes a $k\times k$ Hankel determinant $F(k,n,\beta)$ of suitably normalized Narayana polynomials with indices starting at $n$. The Narayana polynomials are the moments of the Marchenko-Pastur law (which first appeared as the limiting spectral distribution of Wishart random matrices), so these determinants are log-gas averages.

Using this log-gas representation, we show that the leading term of $\log F(k,n,\beta)$ is $(k+n)^2$ times an explicit function of $k/(k+n)$, uniformly in $k$. For $\beta\ne0$, this function has a third-order phase transition at $k/(k+n)=\min(\sqrt{1+\beta},1/\sqrt{1+\beta})$. Below this value, the log-gas has a soft edge. Above it, the gas fills its whole support. When $k/(k+n)$ exceeds this value by at least a fixed $\varepsilon>0$, $F(k,n,\beta)$ equals an elementary pipe-dream upper bound, up to an exponentially small relative error. For $\beta\ne0$, the ratio of $F(k,n,\beta)$ to this bound is the emptiness formation probability of a triangular region in the six-vertex model at its free-fermion point with domain wall boundary conditions. Our asymptotics prove the formula for its free energy, with the third-order transition, proposed by Colomo and Pronko (2024).

From the leading asymptotics of the determinants, we find the growth constant $c_L(\beta)=\lim_{M\to\infty}M^{-2}\log_2\max\Upsilon_w(\beta)$ over layered $w\in S_M$ as the supremum of an explicit function of one variable. For $-1<\beta<1$, the sets of rescaled block boundaries of the maximizers converge in the Hausdorff distance to a geometric progression together with its limit zero, and at $\beta=0$ we recover the ratio and the constant found in Morales, Pak, and Panova (2019) for Schubert polynomials. For $\beta\ge1$, we have $c_L(\beta)=\frac12\log_2(1+\beta)$, which is also the growth constant of the maximum and of the sum of $\Upsilon_w(\beta)$ over all permutations of a given size. This extends the $\beta=1$ result of Morales, Panova, Petrov, and Yeliussizov (2025) to all $\beta\ge1$. For $\beta>1$, we also find the next term, of order $M^{3/2}$, of the layered maximum, and the shape of the maximizers. Finally, a counterexample of Anderson, Panova, and Petrov (2026) to the Merzon-Smirnov conjecture (2016) for Schubert polynomials extends to all $\beta$ near $0$: no layered permutation maximizes $\Upsilon_w(\beta)$ over $S_{17}$.
