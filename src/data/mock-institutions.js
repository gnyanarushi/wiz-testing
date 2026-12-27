
// function to generate the unique id
function uniqueId() {
    return `${Date.now()}${Math.floor(Math.random() * 10000)}`;
}

// This generates a institution with unique values of an institution 
function createInstitution(overrides = {}) {
    const id = uniqueId();
    return {
        institution: {
            name: `Test Academy ${id}`,
            address: `${id} Main Road, Gandhi Nagar`,
            city: "Eluru",
            pincode: "534001",
        },
        head: {
            name: `Test Head ${id}`,
            email: `head.${id}@example.com`,
            phone: `9${String(id).slice(-9)}`,
            attributes: {},
        },
        ...overrides,
    };
}


module.exports = { createInstitution };
