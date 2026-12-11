const abc = ['А', 'Б', 'В', 'Г', 'Д', 'Е', 'Ж', 'З', 'И', 'К']

document.querySelectorAll(".battle-field").forEach((table) => {
    const thead = table.querySelector("thead");
    const tbody = table.querySelector("tbody");
    thead.append(document.createElement("th"));

    for (let i = 0; i < abc.length; i++) {
        const th = document.createElement("th");
        th.textContent = abc[i];
        thead.append(th);
    }

    for (let i = 0; i < 10; i++) {
        const row = document.createElement("tr");
        const th = document.createElement("th");
        th.textContent = i + 1;
        row.append(th);
        for (let i = 0; i < 10; i++) {
            const col = document.createElement("td");
            row.append(col);
        }
        tbody.append(row);
    }

});
