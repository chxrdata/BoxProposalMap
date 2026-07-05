import "https://unpkg.com/maplibre-gl@4.7.1/dist/maplibre-gl.js";

const map = new maplibregl.Map({
    container: 'map',
    style: 'alligatorMapStyle.json',
    center: [-82.35371774106545, 29.646731779818918],
    zoom: 13,
});

map.on('load', async () => {

    const modularIcon = await map.loadImage('icons/modular.png');
    map.addImage('missingModular', modularIcon.data);
    const boxIcon = await map.loadImage('icons/box.png');
    map.addImage('proposedRack', boxIcon.data);

    const modularIconSmall = await map.loadImage('icons/modular-small.png');
    map.addImage('missingModularSmall', modularIconSmall.data);
    const boxIconSmall = await map.loadImage('icons/box-small.png');
    map.addImage('proposedRackSmall', boxIconSmall.data);

    const selectedIcon = await map.loadImage('icons/selected.png');
    map.addImage('selected', selectedIcon.data);


    map.addSource('stops', {
        'type': 'geojson',
        'data': 'ProposedStops.geojson',
    }
    );

    map.addLayer({ //base layer
        'id': 'allStops',
        'type': 'symbol',
        'source': 'stops',
        'layout': {
            'icon-image': '{type}',
            'icon-size': [
                'interpolate',
                ['linear'],
                ['zoom'],
                14, 0.5,
                20, 1
            ],
            'icon-overlap': 'always'
        },
        'paint': {
            'icon-opacity': [
                'interpolate',
                ['linear'],
                ['zoom'],
                13, 0,
                14, 1
            ] // note that features can still be clicked when opacity is 0
        },
    });

    map.addLayer({ //small icons layer
        'id': 'allStopsSmall',
        'type': 'symbol',
        'source': 'stops',
        'layout': {
            'icon-image': '{type}' + 'Small',
            'icon-size': [
                'interpolate',
                ['linear'],
                ['zoom'],
                10, 0.1,
                15, 0.4
            ],
            'icon-overlap': 'always'
        },
        'paint': {
            'icon-opacity': [
                'interpolate',
                ['linear'],
                ['zoom'],
                13, 1,
                14, 0
            ]
        },
        'maxzoom': 14
    });

    map.addLayer({ //selected icon layer
        'id': 'selectedStop',
        'type': 'symbol',
        'source': 'stops',
        'layout': {
            'icon-image': 'selected',
            'icon-size': [
                'interpolate',
                ['linear'],
                ['zoom'],
                10, 0.3,
                20, 0.5
            ],
            'icon-overlap': 'always'
        },
        'filter': ['==', ['get', 'id'], ''],
    });

    //Filter by type checkboxes
    let StopsToFilterArr = ['missingModular', 'proposedRack'];

    document.getElementById('checkboxes').addEventListener('change', (e) => {
        const checkedType = e.target.value;
        const checkedState = e.target.checked;

        //behavior based on checked or unchecked
        if (checkedState) {
            if (!StopsToFilterArr.includes(checkedType)) {
                StopsToFilterArr.push(checkedType)
            }
        } else {
            const index = StopsToFilterArr.indexOf(checkedType);
            if (index > -1) {
                StopsToFilterArr.splice(index, 1);
            }
        }

        //sets typeFilter to stops in in StopsToFilterArr
        const typeFilter = [
            'any', ...StopsToFilterArr.map(type => ['==', ['get', 'type'], type])];

        //applies typeFilter to allStops, allStopsSmall, and selectedStop while keeping selectedStop filter
        map.setFilter('allStops', [
            'all',
            ['!=', ['id'], selectedFeatureId ?? ''],
            typeFilter
        ]);
        map.setFilter('allStopsSmall', [
            'all',
            ['!=', ['id'], selectedFeatureId ?? ''],
            typeFilter
        ]);
        map.setFilter('selectedStop', ['==', ['id'], selectedFeatureId ?? '']);
    })

    let selectedFeatureId = null;
    let currentFeatureCoordinates = undefined;
    const popup = new maplibregl.Popup({
        closeButton: true,
        closeOnClick: true
    });

    // on feature click behavior
    map.on('click', 'allStops', (e) => {

        if (map.getZoom() < 16) {
            map.flyTo({
                center: e.features[0].geometry.coordinates,
                zoom: 16,
            });
        } else {
            map.flyTo({
                center: e.features[0].geometry.coordinates,
                curve: 1,
                speed: 0.6
            });
        }

        //popup behavior
        const name = e.features[0].properties.name;
        const type = e.features[0].properties.type;

        //set up innerHTML
        const titleDiv = '<div class="modal-title">' + name + '</div>'
        let typeTag = '';
        switch (type) {
            case 'missingModular':
                typeTag = '<div class="modular-tag"><span class="modular-icon"></span>Modular Removed</div>';
                break;
            case 'proposedRack':
                typeTag = '<div class="box-tag"><span class="box-icon"></span>Proposed Rack</div>';
                break;
        }
        const HTMLContent = titleDiv + typeTag;


            const featureCoordinates = e.features[0].geometry.coordinates.toString();
            if (currentFeatureCoordinates !== featureCoordinates) {
                currentFeatureCoordinates = featureCoordinates;

                const coordinates = e.features[0].geometry.coordinates.slice();

                // Ensure that if the map is zoomed out such that multiple
                // copies of the feature are visible, the popup appears
                // over the copy being pointed to.
                while (Math.abs(e.lngLat.lng - coordinates[0]) > 180) {
                    coordinates[0] += e.lngLat.lng > coordinates[0] ? 360 : -360;
                }

                // Populate the popup and set its coordinates
                // based on the feature found.
                setTimeout(() => {
                    popup
                    .setLngLat(coordinates)
                    .setHTML(HTMLContent)
                    .addTo(map);
                }, 300)
            
        }
    });

});
