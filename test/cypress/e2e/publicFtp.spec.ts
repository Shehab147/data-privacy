describe('/ftp', () => {
  for (const path of ['/ftp/', '/ftp/acquisitions.md', '/ftp/eastere.gg%2500.md']) {
    it(`should deny ${path}`, () => {
      cy.request({ url: path, failOnStatusCode: false }).its('status').should('eq', 404)
    })
  })
})
