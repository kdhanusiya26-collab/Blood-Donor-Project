const form = document.getElementById("donorForm");
const result = document.getElementById("result");

form.addEventListener("submit", async function(event) {
    event.preventDefault();

    const donor = {
        name: document.getElementById("name").value,
        age: document.getElementById("age").value,
        gender: document.getElementById("gender").value,
        blood: document.getElementById("blood").value,
        location: document.getElementById("location").value,
        phone: document.getElementById("phone").value
    };

    try {
        const response = await fetch("http://localhost:3000/register", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(donor)
        });

        const data = await response.text();

        result.textContent = data;
        result.style.color = response.ok ? "green" : "red";

        if (response.ok) {
    form.reset();
    await loadDonors();

    result.textContent = "Donor Registered Successfully!";
    result.style.color = "green";
} 

    } catch (error) {
        result.textContent = "Server connection failed!";
        result.style.color = "red";
    }
});

async function loadDonors() {
    await searchDonors();
}

async function filterDonors() {
    await searchDonors();
}


async function searchDonors() {
    const donorList = document.getElementById("donorList");
    const searchName = document.getElementById("searchName")
        .value.toLowerCase().trim();
    const selectedBlood = document.getElementById("bloodFilter").value;

    try {
        const response = await fetch("http://localhost:3000/donors");

        if (!response.ok) {
            throw new Error("Unable to load donors");
        }

        const donors = await response.json();

        // Dashboard counts
        document.getElementById("donorCount").textContent = donors.length;

        const bloodCounts = {
            aPositive: "A+",
            aNegative: "A-",
            bPositive: "B+",
            bNegative: "B-",
            abPositive: "AB+",
            abNegative: "AB-",
            oPositive: "O+",
            oNegative: "O-"
        };

        for (const [id, blood] of Object.entries(bloodCounts)) {
            const element = document.getElementById(id);
            if (element) {
                element.textContent =
                    donors.filter(d => d.blood_group === blood).length;
            }
        }

        // Apply filters
        const filteredDonors = donors.filter(donor => {
            const nameMatch = donor.name
                .toLowerCase()
                .includes(searchName);

            const bloodMatch = selectedBlood === "" ||
                selectedBlood === "All" ||
                donor.blood_group === selectedBlood;

            return nameMatch && bloodMatch;
        });

        donorList.innerHTML = "";

        if (filteredDonors.length === 0) {
            donorList.innerHTML =
                "<tr><td colspan='6'>No donors found</td></tr>";
            return;
        }

        filteredDonors.forEach(donor => {
            const row = document.createElement("tr");

            [
                donor.name,
                donor.age,
                donor.gender,
                donor.blood_group,
                donor.location
            ].forEach(value => {
                const cell = document.createElement("td");
                cell.textContent = value;
                row.appendChild(cell);
            });

            // Delete Button
            const actionCell = document.createElement("td");
            const deleteButton = document.createElement("button");

            deleteButton.textContent = "Delete";
            deleteButton.style.background = "#d32f2f";

            deleteButton.addEventListener("click", async () => {
                const confirmDelete = confirm(
                    "Are you sure you want to delete this donor?"
                );

                if (!confirmDelete) return;

                try {
                    const deleteResponse = await fetch(
                        `http://localhost:3000/donors/${donor.id}`,
                        { method: "DELETE" }
                    );

                    const message = await deleteResponse.text();

                    if (deleteResponse.ok) {
                        alert(message);
                        await searchDonors();
                    } else {
                        alert(message);
                    }
                } catch (error) {
                    alert("Unable to delete donor!");
                    console.error(error);
                }
            });

            actionCell.appendChild(deleteButton);
            row.appendChild(actionCell);

            donorList.appendChild(row);
        });

    } catch (error) {
        donorList.innerHTML =
            "<tr><td colspan='6'>Unable to load donors</td></tr>";

        console.error(error);
    }
}


async function exportDonors() {
    try {
        const response = await fetch("http://localhost:3000/donors");

        if (!response.ok) {
            throw new Error("Unable to export donors");
        }

        const donors = await response.json();

        if (donors.length === 0) {
            alert("No donor records available!");
            return;
        }

        const headers = [
            "Name", "Age", "Gender",
            "Blood Group", "Location"
        ];

        const rows = donors.map(donor => [
            donor.name,
            donor.age,
            donor.gender,
            donor.blood_group,
            donor.location
        ]);

        const csv = [
            headers,
            ...rows
        ].map(row =>
            row.map(value =>
                `"${String(value ?? "").replace(/"/g, '""')}"`
            ).join(",")
        ).join("\n");

        const blob = new Blob(["\uFEFF" + csv], {
            type: "text/csv;charset=utf-8;"
        });

        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");

        link.href = url;
        link.download = "LifeLine_Donors.csv";
        link.click();

        URL.revokeObjectURL(url);

    } catch (error) {
        alert("Unable to download donor list!");
        console.error(error);
    }
}