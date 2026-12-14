<template>
  <form @submit.prevent class="space-y-6">
    <div :class="{ 'opacity-50 pointer-events-none': !selectedStation }">
      <label class="block text-sm font-medium text-slate-300 mb-3">Pantalla</label>
      <div class="space-y-3">
        <div class="grid grid-cols-2 gap-3">
          <div v-for="option in Interfaces.slice(0, 2)" :key="option.key" class="relative">
            <input
              :id="option.key"
              :value="option.key"
              :checked="formData.interfaz === option.key"
              @change="emitFormChange({ interfaz: option.key })"
              type="radio"
              class="sr-only"
            />
            <label
              :for="option.key"
              class="flex items-center justify-center p-2 sm:p-3 rounded-lg border cursor-pointer transition-all text-center h-10 sm:h-12"
              :class="
                formData.interfaz === option.key
                  ? 'bg-dark-green border-dark-green text-dark-blue'
                  : 'bg-slate-700 border-slate-600 text-slate-300 hover:bg-slate-600'
              "
            >
              <div class="mr-1 sm:mr-2">
                <DeparturesIcon v-if="option.key === 'departures'" />
                <ArrivalsIcon v-else-if="option.key === 'arrivals'" />
              </div>
              <span class="text-xs sm:text-sm font-bold uppercase">{{ option.label }}</span>
            </label>
          </div>
        </div>

        <div class="grid grid-cols-3 gap-3">
          <div v-for="option in Interfaces.slice(2)" :key="option.key" class="relative">
            <input
              :id="option.key"
              :value="option.key"
              :checked="formData.interfaz === option.key"
              @change="emitFormChange({ interfaz: option.key })"
              type="radio"
              class="sr-only"
            />
            <label
              :for="option.key"
              class="flex items-center justify-center p-2 sm:p-3 rounded-lg border cursor-pointer transition-all text-center h-8 sm:h-10"
              :class="
                formData.interfaz === option.key
                  ? 'bg-dark-green border-dark-green text-dark-blue'
                  : 'bg-slate-700 border-slate-600 text-slate-300 hover:bg-slate-600'
              "
            >
              <div class="mr-1 sm:mr-2">
                <PlatformIcon v-if="option.key === 'platform'" />
                <AlphabeticalIcon v-else-if="option.key === 'alphabetical'" />
                <ClockIcon v-else-if="option.key === 'clock'" />
              </div>
              <span class="text-xs sm:text-sm font-bold uppercase">{{ option.label }}</span>
            </label>
          </div>
        </div>
      </div>
    </div>

    <div
      v-if="formData.interfaz === 'alphabetical'"
      :class="{ 'opacity-50 pointer-events-none': !selectedStation }"
    >
      <label class="block text-sm font-medium text-slate-300 mb-3">Empezar en estación</label>
      <MultiStationFinder
        :model-value="formData.alphabeticalStartStation ? [formData.alphabeticalStartStation] : []"
        :max-selections="1"
        full-width
        @update:model-value="(value) => emitFormChange({ alphabeticalStartStation: value[0] || '' })"
      />
    </div>

    <!-- Traffic, Language in one line -->
    <div
      v-if="formData.interfaz !== 'clock' && formData.interfaz !== 'number'"
      class="grid grid-cols-1 md:grid-cols-2 gap-6"
      :class="{ 'opacity-50 pointer-events-none': !selectedStation }"
    >
      <!-- Traffic Selection -->
      <div>
        <label class="block text-sm font-medium text-slate-300 mb-3">Tráfico</label>
        <div class="flex flex-wrap gap-2">
          <div v-for="option in Traffics" :key="option.key">
            <input
              :id="`traffic-${option.key}`"
              :value="option.key"
              :checked="formData.traffic.includes(option.key)"
              @change="
                (e) => {
                  const newTraffic = e.target.checked
                    ? [...formData.traffic, option.key]
                    : formData.traffic.filter((t) => t !== option.key)
                  emitFormChange({ traffic: newTraffic })
                }
              "
              type="checkbox"
              class="sr-only"
            />
            <label
              :for="`traffic-${option.key}`"
              class="inline-flex items-center px-2 py-1.5 rounded-lg text-xs cursor-pointer transition-all"
              :class="
                formData.traffic.includes(option.key)
                  ? 'bg-dark-green text-dark-blue'
                  : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
              "
            >
              {{ option.label }}
            </label>
          </div>
        </div>
      </div>

      <!-- Language Selection -->
      <div>
        <label class="block text-sm font-medium text-slate-300 mb-3">Idiomas</label>
        <div class="flex flex-wrap gap-2">
          <div v-for="option in Languages" :key="option.key">
            <input
              :id="`lang-${option.key}`"
              :value="option.key"
              :checked="formData.languages.includes(option.key)"
              @change="
                (e) => {
                  const newLanguages = e.target.checked
                    ? [...formData.languages, option.key]
                    : formData.languages.filter((l) => l !== option.key)
                  emitFormChange({ languages: newLanguages })
                }
              "
              type="checkbox"
              class="sr-only"
            />
            <label
              :for="`lang-${option.key}`"
              class="inline-flex items-center px-2 py-1.5 rounded-lg text-xs cursor-pointer transition-all"
              :class="
                formData.languages.includes(option.key)
                  ? 'bg-dark-green text-dark-blue'
                  : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
              "
            >
              {{ option.label }}
            </label>
          </div>
        </div>
      </div>
    </div>

    <!-- Platform Filter in its own line -->
    <div
      v-if="['arrivals', 'departures', 'alphabetical'].includes(formData.interfaz)"
      :class="{ 'opacity-50 pointer-events-none': !selectedStation }"
    >
      <label class="block text-sm font-medium text-slate-300 mb-3">Vías</label>
      <!-- Show all platforms (available + manually added) -->
      <div v-if="allPlatforms.length > 0" class="flex flex-wrap gap-2">
        <div v-for="platform in allPlatforms" :key="platform">
          <input
            :id="`platform-${platform}`"
            :value="platform"
            :checked="formData.platformFilter.includes(platform)"
            @change="
              (e) => {
                const newPlatformFilter = e.target.checked
                  ? [...formData.platformFilter, platform]
                  : formData.platformFilter.filter((p) => p !== platform)
                emitFormChange({ platformFilter: newPlatformFilter })
              }
            "
            type="checkbox"
            class="sr-only"
          />
          <label
            :for="`platform-${platform}`"
            class="inline-flex items-center px-2 py-1 rounded text-sm cursor-pointer transition-all group"
            :class="
              formData.platformFilter.includes(platform)
                ? 'bg-dark-green text-dark-blue'
                : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
            "
          >
            {{ platform }}
            <!-- Show X button for manually added platforms -->
            <button
              v-if="!availablePlatforms.includes(platform)"
              @click.prevent="removePlatform(platform)"
              class="ml-1 opacity-50 hover:opacity-100 w-3 h-3 flex items-center justify-center"
              :class="
                formData.platformFilter.includes(platform) ? 'text-dark-blue' : 'text-slate-300'
              "
            >
              <CloseIcon />
            </button>
          </label>
        </div>
        <!-- Single custom platform input -->
        <div class="flex items-center gap-1">
          <input
            :value="manualPlatform"
            @input="manualPlatform = $event.target.value"
            type="text"
            placeholder="Ej: 1A"
            class="w-16 px-2 py-1 bg-slate-700 border border-slate-600 rounded text-sm text-white placeholder-slate-400 focus:border-dark-green"
            @keyup.enter="addManualPlatform"
          />
          <button
            @click.prevent="addManualPlatform"
            class="px-2 py-1 bg-slate-700 text-slate-300 text-sm rounded border border-slate-600 hover:bg-slate-600 transition-colors flex-shrink-0"
          >
            <span class="text-xs">+</span>
          </button>
        </div>
      </div>
      <!-- When no platforms are available at all, show manual input with instructions -->
      <div v-else class="space-y-3">
        <div class="flex flex-wrap gap-2">
          <!-- Display manually added platforms -->
          <div v-for="platform in formData.platformFilter" :key="platform" class="group">
            <div
              class="inline-flex items-center px-2 py-1 rounded text-sm bg-dark-green text-dark-blue"
            >
              {{ platform }}
              <button
                @click.prevent="removePlatform(platform)"
                class="ml-1 text-dark-blue opacity-50 hover:opacity-100 w-4 h-4 flex items-center justify-center"
              >
                <CloseIcon class="h-3 w-3" />
              </button>
            </div>
          </div>

          <!-- Compact manual input -->
          <div class="flex items-center gap-1">
            <input
              :value="manualPlatform"
              @input="manualPlatform = $event.target.value"
              type="text"
              placeholder="Ej: 2, 4"
              class="w-16 px-2 py-1 bg-slate-700 border border-slate-600 rounded text-sm text-white placeholder-slate-400 focus:border-dark-green"
              @keyup.enter="addManualPlatform"
            />
            <button
              @click.prevent="addManualPlatform"
              class="px-2 py-1 bg-slate-700 text-slate-300 text-sm rounded border border-slate-600 hover:bg-slate-600 transition-colors flex-shrink-0"
            >
              <span class="text-xs">+</span>
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Estaciones con parada and Línea de cercanías in two columns -->
    <div
      v-if="['arrivals', 'departures', 'alphabetical'].includes(formData.interfaz)"
      class="grid grid-cols-1 md:grid-cols-2 gap-6"
      :class="{ 'opacity-50 pointer-events-none': !selectedStation }"
    >
      <div v-if="formData.interfaz === 'alphabetical'">
        <label class="block text-sm font-medium text-slate-300 mb-3">Estaciones a mostrar</label>
        <MultiStationFinder
          :model-value="formData.alphabeticalStations"
          @update:model-value="(value) => emitFormChange({ alphabeticalStations: value })"
        />
      </div>
      <!-- Estaciones con parada Filter -->
      <div>
        <label class="block text-sm font-medium text-slate-300 mb-3">Estaciones con parada</label>
        <MultiStationFinder
          :model-value="formData.stopFilter"
          @update:model-value="(value) => emitFormChange({ stopFilter: value })"
        />
      </div>

      <!-- Línea de cercanías Filter -->
      <div>
        <label class="block text-sm font-medium text-slate-300 mb-3"
          >Línea cercanías/rodalies</label
        >
        <div class="flex flex-wrap gap-2">
          <!-- Display manually added custom filters -->
          <div v-for="filter in formData.customFilter" :key="filter" class="group">
            <div
              class="inline-flex items-center px-2 py-1 rounded text-sm bg-dark-green text-dark-blue"
            >
              {{ filter }}
              <button
                @click.prevent="removeCustomFilter(filter)"
                class="ml-1 text-dark-blue opacity-50 hover:opacity-100 w-4 h-4 flex items-center justify-center"
              >
                <CloseIcon class="h-3 w-3" />
              </button>
            </div>
          </div>

          <!-- Compact manual input for new custom filter -->
          <div class="flex items-center gap-1">
            <input
              :value="manualCustomFilter"
              @input="manualCustomFilter = $event.target.value"
              type="text"
              placeholder="Ej: C1, R4"
              class="w-20 px-2 py-1 bg-slate-700 border border-slate-600 rounded text-sm text-white placeholder-slate-400 focus:border-dark-green"
              @keyup.enter="addManualCustomFilter"
            />
            <button
              @click.prevent="addManualCustomFilter"
              class="px-2 py-1 bg-slate-700 text-slate-300 text-sm rounded border border-slate-600 hover:bg-slate-600 transition-colors flex-shrink-0"
            >
              <span class="text-xs">+</span>
            </button>
          </div>
        </div>
      </div>
      <div v-if="formData.interfaz === 'alphabetical'">
        <label for="alphabeticalNetwork" class="block text-sm font-medium text-slate-300 mb-3"
          >Logotipo de red</label
        >
        <SelectField
          id="alphabeticalNetwork"
          :value="formData.alphabeticalNetwork"
          @change="(e) => emitFormChange({ alphabeticalNetwork: e.target.value })"
        >
          <option value="">Sin logotipo</option>
          <option value="ADIF">ADIF</option>
          <option value="BUS">Autobús</option>
          <option value="AEROPUERTO">Aeropuerto</option>
        </SelectField>
      </div>
    </div>

    <!-- Company and Product Filters with custom widths -->
    <div
      v-if="['arrivals', 'departures', 'alphabetical'].includes(formData.interfaz)"
      class="grid grid-cols-1 md:grid-cols-3 gap-6"
      :class="{ 'opacity-50 pointer-events-none': !selectedStation }"
    >
      <!-- Company Filter (33%) -->
      <div class="md:col-span-1">
        <label class="block text-sm font-medium text-slate-300 mb-3">Compañías</label>
        <div class="flex flex-wrap gap-2">
          <div v-for="company in availableCompanies" :key="company.key">
            <input
              :id="`company-${company.key}`"
              :value="company.key"
              :checked="formData.companyFilter.includes(company.key)"
              @change="
                (e) => {
                  const newCompanyFilter = e.target.checked
                    ? [...formData.companyFilter, company.key]
                    : formData.companyFilter.filter((c) => c !== company.key)
                  emitFormChange({ companyFilter: newCompanyFilter })
                }
              "
              type="checkbox"
              class="sr-only"
            />
            <label
              :for="`company-${company.key}`"
              class="inline-flex items-center px-2 py-1.5 rounded-lg text-xs cursor-pointer transition-all"
              :class="
                formData.companyFilter.includes(company.key)
                  ? 'bg-dark-green text-dark-blue'
                  : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
              "
            >
              {{ company.label }}
            </label>
          </div>
        </div>
      </div>

      <!-- Product Filter (66%) -->
      <div class="md:col-span-2">
        <label class="block text-sm font-medium text-slate-300 mb-3">Productos</label>
        <div class="flex flex-wrap gap-2">
          <div v-for="product in availableProducts" :key="product.key">
            <input
              :id="`product-${product.key}`"
              :value="product.key"
              :checked="formData.productFilter.includes(product.key)"
              @change="
                (e) => {
                  const newProductFilter = e.target.checked
                    ? [...formData.productFilter, product.key]
                    : formData.productFilter.filter((p) => p !== product.key)
                  emitFormChange({ productFilter: newProductFilter })
                }
              "
              type="checkbox"
              class="sr-only"
            />
            <label
              :for="`product-${product.key}`"
              class="inline-flex items-center px-2 py-1.5 rounded-lg text-xs cursor-pointer transition-all"
              :class="
                formData.productFilter.includes(product.key)
                  ? 'bg-dark-green text-dark-blue'
                  : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
              "
            >
              {{ product.label }}
            </label>
          </div>
        </div>
      </div>
    </div>

    <!-- Conditional Fields for Arrivals/Departures -->
    <div
      v-if="formData.interfaz === 'arrivals' || formData.interfaz === 'departures'"
      class="space-y-6"
      :class="{ 'opacity-50 pointer-events-none': !selectedStation }"
    >
      <div
        class="flex flex-wrap gap-3"
        :class="{ 'opacity-50 pointer-events-none': !selectedStation }"
      >
        <div v-for="option in VisualizationOptions" :key="option.key" class="relative">
          <input
            :id="option.key"
            :checked="formData[option.key]"
            @change="(e) => emitFormChange({ [option.key]: e.target.checked })"
            type="checkbox"
            class="sr-only"
          />
          <label
            :for="option.key"
            class="flex items-center px-3 py-2 rounded-lg text-sm cursor-pointer transition-all"
            :class="
              formData[option.key]
                ? 'bg-slate-600 text-white'
                : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
            "
          >
            <div
              class="w-3 h-3 rounded border mr-2 flex items-center justify-center"
              :class="formData[option.key] ? 'border-white bg-white' : 'border-slate-400'"
            >
              <CheckmarkIcon v-if="formData[option.key]" />
            </div>
            {{ option.label }}
          </label>
        </div>
      </div>

      <!-- Subtitle -->
      <div :class="{ 'opacity-50 pointer-events-none': !selectedStation }">
        <label for="subtitle" class="block text-sm font-medium text-slate-300 mb-2">Subtítulo</label>
        <div class="grid gap-2" :class="{ 'md:grid-cols-2': subtitleTakesParam }">
          <SelectField
            id="subtitle"
            :value="formData.subtitle"
            @change="(e) => emitFormChange({ subtitle: e.target.value })"
          >
            <option value="">Seleccionar subtítulo</option>
            <option v-for="subtitle in SubtitlesList" :key="subtitle.key" :value="subtitle.key">
              {{ subtitle.label }}
            </option>
          </SelectField>
          <input
            v-show="subtitleTakesParam"
            :value="formData.subtitleParam"
            @input="(e) => emitFormChange({ subtitleParam: e.target.value })"
            type="text"
            :placeholder="
              formData.subtitle === 'operador:$' ? 'Nombre del operador' : 'Número de vía/acceso'
            "
            class="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white placeholder-slate-400"
          />
        </div>
      </div>
    </div>

    <!-- Infotren Vista 1.9 alphabetical station board -->
    <div
      v-if="formData.interfaz === 'alphabetical'"
      class="space-y-5"
      :class="{ 'opacity-50 pointer-events-none': !selectedStation }"
    >
      <div class="flex flex-wrap gap-3">
        <div v-for="option in AlphabeticalVisualizationOptions" :key="option.key" class="relative">
          <input
            :id="`alphabetical-${option.key}`"
            :checked="formData[option.key]"
            @change="(e) => emitFormChange({ [option.key]: e.target.checked })"
            type="checkbox"
            class="sr-only"
          />
          <label
            :for="`alphabetical-${option.key}`"
            class="flex items-center px-3 py-2 rounded-lg text-sm cursor-pointer transition-all"
            :class="
              formData[option.key]
                ? 'bg-slate-600 text-white'
                : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
            "
          >
            <div
              class="w-3 h-3 rounded border mr-2 flex items-center justify-center"
              :class="formData[option.key] ? 'border-white bg-white' : 'border-slate-400'"
            >
              <CheckmarkIcon v-if="formData[option.key]" />
            </div>
            {{ option.label }}
          </label>
        </div>
      </div>
      <div>
        <label for="alphabeticalStationNames" class="block text-sm font-medium text-slate-300 mb-2"
          >Nombres alternativos</label
        >
        <input
          id="alphabeticalStationNames"
          :value="formData.alphabeticalStationNames"
          @input="(e) => emitFormChange({ alphabeticalStationNames: e.target.value })"
          type="text"
          placeholder="31412:A Coruña Centro,60000:Atocha"
          class="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white placeholder-slate-400"
        />
        <p class="text-xs text-slate-400 mt-1">
          Código:nombre. Solo se ve si la estación aparece en el panel; el nuevo nombre puede
          cambiar su posición alfabética.
        </p>
      </div>
    </div>

    <!-- Conditional Fields for Platform -->
    <div
      v-if="formData.interfaz === 'platform'"
      class="space-y-6"
      :class="{ 'opacity-50 pointer-events-none': !selectedStation }"
    >
      <div>
        <label class="block text-sm font-medium text-slate-300 mb-3">Vías</label>
        <!-- Show all platforms (available + manually added) -->
        <div v-if="allPlatformLocations.length > 0" class="flex flex-wrap gap-2">
          <div v-for="platform in allPlatformLocations" :key="platform">
            <input
              :id="`platform-loc-${platform}`"
              :value="platform"
              :checked="formData.platformLocations.includes(platform)"
              @change="
                (e) => {
                  if (e.target.checked) {
                    // Adding platform
                    const newPlatformLocations = [...formData.platformLocations, platform]
                    emitFormChange({ platformLocations: newPlatformLocations })
                  } else {
                    // Removing platform - also clean up from left/right/forward arrays
                    const newPlatformLocations = formData.platformLocations.filter(
                      (p) => p !== platform,
                    )
                    const newPlatformLocationLeft = formData.platformLocationLeft.filter(
                      (p) => p !== platform,
                    )
                    const newPlatformLocationRight = formData.platformLocationRight.filter(
                      (p) => p !== platform,
                    )
                    const newPlatformLocationForwardLeft = (
                      formData.platformLocationForwardLeft || []
                    ).filter((p) => p !== platform)
                    const newPlatformLocationForwardRight = (
                      formData.platformLocationForwardRight || []
                    ).filter((p) => p !== platform)

                    emitFormChange({
                      platformLocations: newPlatformLocations,
                      platformLocationLeft: newPlatformLocationLeft,
                      platformLocationRight: newPlatformLocationRight,
                      platformLocationForwardLeft: newPlatformLocationForwardLeft,
                      platformLocationForwardRight: newPlatformLocationForwardRight,
                    })
                  }
                }
              "
              type="checkbox"
              class="sr-only"
            />
            <label
              :for="`platform-loc-${platform}`"
              class="inline-flex items-center px-2 py-1 rounded text-sm cursor-pointer transition-all group"
              :class="
                formData.platformLocations.includes(platform)
                  ? 'bg-dark-green text-dark-blue'
                  : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
              "
            >
              {{ platform }}
              <!-- Show X button for manually added platforms -->
              <button
                v-if="!availablePlatforms.includes(platform)"
                @click.prevent="removePlatformLocation(platform)"
                class="ml-1 opacity-50 hover:opacity-100 w-3 h-3 flex items-center justify-center"
                :class="
                  formData.platformLocations.includes(platform)
                    ? 'text-dark-blue'
                    : 'text-slate-300'
                "
              >
                <CloseIcon />
              </button>
            </label>
          </div>
          <!-- Single custom platform input -->
          <div class="flex items-center gap-1">
            <input
              :value="manualPlatform"
              @input="manualPlatform = $event.target.value"
              type="text"
              placeholder="Ej: 1A"
              class="w-16 px-2 py-1 bg-slate-700 border border-slate-600 rounded text-sm text-white placeholder-slate-400 focus:border-dark-green"
              @keyup.enter="addManualPlatformLocation"
            />
            <button
              @click.prevent="addManualPlatformLocation"
              class="px-2 py-1 bg-slate-700 text-slate-300 text-sm rounded border border-slate-600 hover:bg-slate-600 transition-colors flex-shrink-0"
            >
              <span class="text-xs">+</span>
            </button>
          </div>
        </div>
        <!-- When no platforms are available at all, show manual input with instructions -->
        <div v-else class="space-y-3">
          <p class="text-sm text-slate-400">No hay información de vías. Introduce manualmente:</p>
          <div class="flex flex-wrap gap-2">
            <!-- Display manually added platforms -->
            <div v-for="platform in formData.platformLocations" :key="platform" class="group">
              <div
                class="inline-flex items-center px-2 py-1 rounded text-sm bg-dark-green text-dark-blue"
              >
                {{ platform }}
                <button
                  @click.prevent="removePlatformLocation(platform)"
                  class="ml-1 text-dark-blue opacity-50 hover:opacity-100 w-4 h-4 flex items-center justify-center"
                >
                  <CloseIcon class="h-3 w-3" />
                </button>
              </div>
            </div>

            <!-- Compact manual input -->
            <div class="flex items-center gap-1">
              <input
                :value="manualPlatform"
                @input="manualPlatform = $event.target.value"
                type="text"
                placeholder="Ej: 1A"
                class="w-16 px-2 py-1 bg-slate-700 border border-slate-600 rounded text-sm text-white placeholder-slate-400 focus:border-dark-green"
                @keyup.enter="addManualPlatformLocation"
              />
              <button
                @click.prevent="addManualPlatformLocation"
                class="px-2 py-1 bg-slate-700 text-slate-300 text-sm rounded border border-slate-600 hover:bg-slate-600 transition-colors flex-shrink-0"
              >
                <span class="text-xs">+</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- Platform Selection Left / Right / Forward -->
      <div v-if="availablePlatformsForSelection.length > 0" class="space-y-4">
        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
          <!-- Left Platforms -->
          <div>
            <label class="block text-sm font-medium text-slate-300 mb-3">Vías a la izquierda</label>
            <div class="flex flex-wrap gap-2">
              <div v-for="platform in availableLeftPlatforms" :key="`left-${platform}`">
                <input
                  :id="`platform-left-${platform}`"
                  :value="platform"
                  :checked="formData.platformLocationLeft.includes(platform)"
                  @change="
                    (e) => {
                      const newPlatformLocationLeft = e.target.checked
                        ? [...formData.platformLocationLeft, platform]
                        : formData.platformLocationLeft.filter((p) => p !== platform)
                      emitFormChange({ platformLocationLeft: newPlatformLocationLeft })
                    }
                  "
                  type="checkbox"
                  class="sr-only"
                />
                <label
                  :for="`platform-left-${platform}`"
                  class="inline-flex items-center px-2 py-1 rounded text-sm cursor-pointer transition-all"
                  :class="
                    formData.platformLocationLeft.includes(platform)
                      ? 'bg-dark-green text-dark-blue'
                      : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                  "
                >
                  {{ platform }}
                </label>
              </div>
              <div v-if="availableLeftPlatforms.length === 0" class="text-sm text-slate-400">
                Todas las vías están asignadas
              </div>
            </div>
          </div>

          <!-- Right Platforms -->
          <div>
            <label class="block text-sm font-medium text-slate-300 mb-3">Vías a la derecha</label>
            <div class="flex flex-wrap gap-2">
              <div v-for="platform in availableRightPlatforms" :key="`right-${platform}`">
                <input
                  :id="`platform-right-${platform}`"
                  :value="platform"
                  :checked="formData.platformLocationRight.includes(platform)"
                  @change="
                    (e) => {
                      const newPlatformLocationRight = e.target.checked
                        ? [...formData.platformLocationRight, platform]
                        : formData.platformLocationRight.filter((p) => p !== platform)
                      emitFormChange({ platformLocationRight: newPlatformLocationRight })
                    }
                  "
                  type="checkbox"
                  class="sr-only"
                />
                <label
                  :for="`platform-right-${platform}`"
                  class="inline-flex items-center px-2 py-1 rounded text-sm cursor-pointer transition-all"
                  :class="
                    formData.platformLocationRight.includes(platform)
                      ? 'bg-dark-green text-dark-blue'
                      : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                  "
                >
                  {{ platform }}
                </label>
              </div>
              <div v-if="availableRightPlatforms.length === 0" class="text-sm text-slate-400">
                Todas las vías están asignadas
              </div>
            </div>
          </div>
        </div>

        <!-- Forward-Left / Forward-Right -->
        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
          <!-- Forward-Left Platforms -->
          <div>
            <label class="block text-sm font-medium text-slate-300 mb-3"
              >Vías adelante-izquierda</label
            >
            <div class="flex flex-wrap gap-2">
              <div v-for="platform in availableForwardLeftPlatforms" :key="`fwd-left-${platform}`">
                <input
                  :id="`platform-fwd-left-${platform}`"
                  :value="platform"
                  :checked="(formData.platformLocationForwardLeft || []).includes(platform)"
                  @change="
                    (e) => {
                      const current = formData.platformLocationForwardLeft || []
                      const updated = e.target.checked
                        ? [...current, platform]
                        : current.filter((p) => p !== platform)
                      emitFormChange({ platformLocationForwardLeft: updated })
                    }
                  "
                  type="checkbox"
                  class="sr-only"
                />
                <label
                  :for="`platform-fwd-left-${platform}`"
                  class="inline-flex items-center px-2 py-1 rounded text-sm cursor-pointer transition-all"
                  :class="
                    (formData.platformLocationForwardLeft || []).includes(platform)
                      ? 'bg-dark-green text-dark-blue'
                      : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                  "
                >
                  {{ platform }}
                </label>
              </div>
              <div v-if="availableForwardLeftPlatforms.length === 0" class="text-sm text-slate-400">
                Todas las vías están asignadas
              </div>
            </div>
          </div>

          <!-- Forward-Right Platforms -->
          <div>
            <label class="block text-sm font-medium text-slate-300 mb-3"
              >Vías adelante-derecha</label
            >
            <div class="flex flex-wrap gap-2">
              <div
                v-for="platform in availableForwardRightPlatforms"
                :key="`fwd-right-${platform}`"
              >
                <input
                  :id="`platform-fwd-right-${platform}`"
                  :value="platform"
                  :checked="(formData.platformLocationForwardRight || []).includes(platform)"
                  @change="
                    (e) => {
                      const current = formData.platformLocationForwardRight || []
                      const updated = e.target.checked
                        ? [...current, platform]
                        : current.filter((p) => p !== platform)
                      emitFormChange({ platformLocationForwardRight: updated })
                    }
                  "
                  type="checkbox"
                  class="sr-only"
                />
                <label
                  :for="`platform-fwd-right-${platform}`"
                  class="inline-flex items-center px-2 py-1 rounded text-sm cursor-pointer transition-all"
                  :class="
                    (formData.platformLocationForwardRight || []).includes(platform)
                      ? 'bg-dark-green text-dark-blue'
                      : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                  "
                >
                  {{ platform }}
                </label>
              </div>
              <div
                v-if="availableForwardRightPlatforms.length === 0"
                class="text-sm text-slate-400"
              >
                Todas las vías están asignadas
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label for="platformMode" class="block text-sm font-medium text-slate-300 mb-2"
            >Modo de andén</label
          >
          <SelectField
            id="platformMode"
            :value="formData.platformMode"
            @change="(e) => emitFormChange({ platformMode: e.target.value })"
          >
            <option v-for="mode in PlatformModes" :key="mode.key" :value="mode.value">
              {{ mode.label }}
            </option>
          </SelectField>
        </div>
        <div>
          <label for="platformTrigger" class="block text-sm font-medium text-slate-300 mb-2"
            >Trigger de andén</label
          >
          <SelectField
            id="platformTrigger"
            :value="formData.platformTrigger"
            @change="(e) => emitFormChange({ platformTrigger: e.target.value })"
          >
            <option
              v-for="trigger in PlatformTriggerList"
              :key="trigger.key"
              :value="trigger.value"
            >
              {{ trigger.label }}
            </option>
          </SelectField>
        </div>
      </div>

      <div class="flex flex-wrap gap-3">
        <div v-for="option in PlatformBooleanOptions" :key="option.key" class="relative">
          <input
            :id="option.key"
            :checked="formData[option.key]"
            @change="(e) => emitFormChange({ [option.key]: e.target.checked })"
            type="checkbox"
            class="sr-only"
          />
          <label
            :for="option.key"
            class="flex items-center px-3 py-2 rounded-lg text-sm cursor-pointer transition-all"
            :class="
              formData[option.key]
                ? 'bg-slate-600 text-white'
                : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
            "
          >
            <div
              class="w-3 h-3 rounded border mr-2 flex items-center justify-center"
              :class="formData[option.key] ? 'border-white bg-white' : 'border-slate-400'"
            >
              <CheckmarkIcon v-if="formData[option.key]" />
            </div>
            {{ option.label }}
          </label>
        </div>
      </div>
    </div>

    <!-- Conditional Fields for Number -->
    <div
      v-if="formData.interfaz === 'number'"
      class="space-y-6"
      :class="{ 'opacity-50 pointer-events-none': !selectedStation }"
    >
      <div>
        <label class="block text-sm font-medium text-slate-300 mb-2">Número a mostrar</label>
        <input
          :value="formData.displayNumber"
          @input="(e) => emitFormChange({ displayNumber: e.target.value })"
          class="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white"
        />
      </div>
    </div>

    <div
      v-if="
        formData.interfaz !== 'number' &&
        formData.interfaz !== 'clock' &&
        formData.interfaz !== 'alphabetical'
      "
      :class="{ 'opacity-50 pointer-events-none': !selectedStation }"
    >
      <label class="block text-sm font-medium text-slate-300 mb-3">Tamaño de fuente</label>
      <div class="grid gap-2 grid-cols-1 md:grid-cols-2">
        <div>
          <div class="flex items-center gap-4 mb-3">
            <div class="w-full">
              <input
                :value="formData.fontSize"
                @input="(e) => emitFormChange({ fontSize: parseInt(e.target.value) })"
                type="range"
                min="0"
                max="3"
                step="1"
                class="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer slider"
              />
            </div>
          </div>
          <div class="flex justify-between text-xs text-slate-400 mt-1">
            <span>Auto</span>
            <span>Pequeño</span>
            <span>Mediano</span>
            <span>Grande</span>
          </div>
        </div>
      </div>
    </div>

    <!-- Simular parámetros -->
    <div
      v-if="formData.interfaz !== 'clock'"
      class="border border-slate-600 rounded-lg overflow-hidden"
    >
      <button
        type="button"
        :aria-expanded="showSimulationSection"
        aria-controls="simulation-options"
        @click="showSimulationSection = !showSimulationSection"
        class="group w-full flex cursor-pointer items-center justify-between px-4 py-3 bg-slate-800 text-slate-300 text-sm font-medium hover:bg-slate-700 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-dark-green transition-colors"
      >
        <span>Simular parámetros</span>
        <ChevronDownIcon
          class="transition-transform group-aria-expanded:rotate-180 group-aria-expanded:text-dark-green motion-reduce:transition-none"
        />
      </button>
      <div id="simulation-options" v-show="showSimulationSection" class="p-4 space-y-4 bg-slate-800">
        <p class="text-xs text-slate-400">
          Estos controles inyectan datos falsos para poder previsualizar funcionalidades. No afectan
          a la URL compartible ni a la pantalla en modo completo.
        </p>

        <div class="flex flex-wrap gap-2">
          <!-- Simular enrutamiento de andén -->
          <div>
            <input
              id="simulatePlatformRouting"
              type="checkbox"
              :checked="formData.simulatePlatformRouting"
              @change="(e) => emitFormChange({ simulatePlatformRouting: e.target.checked })"
              class="sr-only"
            />
            <label
              for="simulatePlatformRouting"
              class="inline-flex items-center px-2 py-1.5 rounded-lg text-xs cursor-pointer transition-all"
              :class="
                formData.simulatePlatformRouting
                  ? 'bg-dark-green text-dark-blue'
                  : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
              "
            >
              Composición del tren en andenes
            </label>
          </div>

          <!-- Simular acceso cerrado -->
          <div>
            <input
              id="simulateClosedCheckIn"
              type="checkbox"
              :checked="formData.simulateClosedCheckIn"
              @change="(e) => emitFormChange({ simulateClosedCheckIn: e.target.checked })"
              class="sr-only"
            />
            <label
              for="simulateClosedCheckIn"
              class="inline-flex items-center px-2 py-1.5 rounded-lg text-xs cursor-pointer transition-all"
              :class="
                formData.simulateClosedCheckIn
                  ? 'bg-dark-green text-dark-blue'
                  : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
              "
            >
              Acceso cerrado en trenes impares
            </label>
          </div>

          <!-- Simular tren de solo bajada -->
          <div>
            <input
              id="simulateAlightingOnly"
              type="checkbox"
              :checked="formData.simulateAlightingOnly"
              @change="(e) => emitFormChange({ simulateAlightingOnly: e.target.checked })"
              class="sr-only"
            />
            <label
              for="simulateAlightingOnly"
              class="inline-flex items-center px-2 py-1.5 rounded-lg text-xs cursor-pointer transition-all"
              :class="
                formData.simulateAlightingOnly
                  ? 'bg-dark-green text-dark-blue'
                  : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
              "
            >
              Trenes sin parada en trenes pares
            </label>
          </div>

          <!-- Simular hora de apertura de acceso -->
          <div>
            <input
              id="simulateAccessOpeningMargin"
              type="checkbox"
              :checked="formData.simulateAccessOpeningMargin"
              @change="(e) => emitFormChange({ simulateAccessOpeningMargin: e.target.checked })"
              class="sr-only"
            />
            <label
              for="simulateAccessOpeningMargin"
              class="inline-flex items-center px-2 py-1.5 rounded-lg text-xs cursor-pointer transition-all"
              :class="
                formData.simulateAccessOpeningMargin
                  ? 'bg-dark-green text-dark-blue'
                  : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
              "
            >
              Hora prevista de apertura de acceso
            </label>
          </div>
        </div>

        <!-- Simular alerta -->
        <div>
          <label for="simulateAlertType" class="block text-sm font-medium text-slate-300 mb-2"
            >Simular alerta</label
          >
          <SelectField
            id="simulateAlertType"
            :value="formData.simulateAlertType"
            @change="(e) => emitFormChange({ simulateAlertType: e.target.value })"
            class="text-sm"
          >
            <option value="">Sin alerta simulada</option>
            <option value="warning">Aviso — Líneas C-2 y C-5 cortadas</option>
            <option value="info">Información — Retrasos generalizados en todas las líneas</option>
            <option value="works">Obras — Obras de mejora en la estación</option>
            <option value="severe">Grave — Cierre total de la red ferroviaria</option>
          </SelectField>
        </div>
      </div>
    </div>
  </form>
</template>

<script setup>
import { computed, ref } from 'vue'
import DeparturesIcon from './icons/DeparturesIcon.vue'
import ArrivalsIcon from './icons/ArrivalsIcon.vue'
import PlatformIcon from './icons/PlatformIcon.vue'
import ClockIcon from './icons/ClockIcon.vue'
import AlphabeticalIcon from './icons/AlphabeticalIcon.vue'
import CloseIcon from './icons/CloseIcon.vue'
import CheckmarkIcon from './icons/CheckmarkIcon.vue'
import ChevronDownIcon from './icons/ChevronDownIcon.vue'
import SelectField from './SelectField.vue'
import MultiStationFinder from './MultiStationFinder.vue'
import {
  Interfaces,
  Traffics,
  Languages,
  Companies,
  SubtitlesList,
  PlatformModes,
  PlatformTriggerList,
  Products,
  VisualizationOptions,
  AlphabeticalVisualizationOptions,
  PlatformBooleanOptions,
} from '../constants'

const props = defineProps({
  formData: {
    type: Object,
    required: true,
  },
  selectedStation: {
    type: Object,
    default: null,
  },
  adifData: {
    type: Object,
    default: null,
  },
})

const emit = defineEmits(['form-change'])

// Local state for simulation section visibility
const showSimulationSection = ref(false)

// Local state for manual platform input
const manualPlatform = ref('')

// Local state for manual custom filter input
const manualCustomFilter = ref('')

// Computed properties for platforms
const availablePlatforms = computed(() => {
  const platforms = Object.keys(props.adifData?.station_settings?.platforms || {})
  return platforms.sort((a, b) => {
    // Try to sort numerically first
    const numA = parseInt(a, 10)
    const numB = parseInt(b, 10)

    if (!isNaN(numA) && !isNaN(numB)) {
      return numA - numB
    }

    // Fall back to string comparison
    return a.localeCompare(b)
  })
})

const allPlatforms = computed(() => {
  const available = availablePlatforms.value
  const manual = props.formData.platformFilter.filter((p) => !available.includes(p))
  return [...available, ...manual].sort((a, b) => {
    // Try to sort numerically first
    const numA = parseInt(a, 10)
    const numB = parseInt(b, 10)

    if (!isNaN(numA) && !isNaN(numB)) {
      return numA - numB
    }

    // Fall back to string comparison
    return a.localeCompare(b)
  })
})

const allPlatformLocations = computed(() => {
  const available = availablePlatforms.value
  const manual = props.formData.platformLocations.filter((p) => !available.includes(p))
  return [...available, ...manual].sort((a, b) => {
    // Try to sort numerically first
    const numA = parseInt(a, 10)
    const numB = parseInt(b, 10)

    if (!isNaN(numA) && !isNaN(numB)) {
      return numA - numB
    }

    // Fall back to string comparison
    return a.localeCompare(b)
  })
})

// Computed properties for platform selection (only selected platforms can be chosen for left/right)
const availablePlatformsForSelection = computed(() => {
  return props.formData.platformLocations
})

const availableRightPlatforms = computed(() => {
  return availablePlatformsForSelection.value.filter(
    (platform) =>
      !props.formData.platformLocationLeft.includes(platform) &&
      !props.formData.platformLocationForwardLeft?.includes(platform) &&
      !props.formData.platformLocationForwardRight?.includes(platform),
  )
})

const availableLeftPlatforms = computed(() => {
  return availablePlatformsForSelection.value.filter(
    (platform) =>
      !props.formData.platformLocationRight.includes(platform) &&
      !props.formData.platformLocationForwardLeft?.includes(platform) &&
      !props.formData.platformLocationForwardRight?.includes(platform),
  )
})

const availableForwardLeftPlatforms = computed(() => {
  return availablePlatformsForSelection.value.filter(
    (platform) =>
      !props.formData.platformLocationLeft.includes(platform) &&
      !props.formData.platformLocationRight.includes(platform) &&
      !props.formData.platformLocationForwardRight?.includes(platform),
  )
})

const availableForwardRightPlatforms = computed(() => {
  return availablePlatformsForSelection.value.filter(
    (platform) =>
      !props.formData.platformLocationLeft.includes(platform) &&
      !props.formData.platformLocationRight.includes(platform) &&
      !props.formData.platformLocationForwardLeft?.includes(platform),
  )
})

// Computed properties for companies
const availableCompanies = computed(() => {
  const staticCompanies = [...Companies]
  return staticCompanies

  // Extract companies from train data
  const trains = props.adifData?.trains || []
  const trainCompanies = new Set()

  trains.forEach((train) => {
    if (train.company && train.company.trim()) {
      trainCompanies.add(train.company.trim().toUpperCase())
    }
  })

  // Convert train companies to the same format as static companies
  const dynamicCompanies = Array.from(trainCompanies).map((company) => ({
    key: company,
    value: company,
    label: company,
    fromTrains: true,
  }))

  // Filter out duplicates and merge
  const allCompanies = [...staticCompanies]
  dynamicCompanies.forEach((dynamic) => {
    // Check if this company value already exists in any static company's value field
    const existsInStatic = staticCompanies.some((staticCompany) =>
      staticCompany.value.split(',').some((val) => val.trim() === dynamic.value),
    )

    if (!existsInStatic && !allCompanies.find((c) => c.key === dynamic.key)) {
      allCompanies.push(dynamic)
    }
  })

  return allCompanies
})

// Computed properties for products
const availableProducts = computed(() => {
  const staticProducts = [...Products]
  return staticProducts

  // Extract products from train data
  const trains = props.adifData?.trains || []
  const trainProducts = new Set()

  trains.forEach((train) => {
    // Skip products from Cercanías trains (traffic type 'C')
    if (train.traffic_type === 'C') {
      return
    }

    if (train.commercial_id && Array.isArray(train.commercial_id)) {
      train.commercial_id.forEach((commercial) => {
        if (commercial.product && commercial.product.trim()) {
          trainProducts.add(commercial.product.trim().toUpperCase())
        }
      })
    }
  })

  // Convert train products to the same format as static products
  const dynamicProducts = Array.from(trainProducts).map((product) => ({
    key: product,
    value: product,
    label: product,
    fromTrains: true,
  }))

  // Filter out duplicates and merge
  const allProducts = [...staticProducts]
  dynamicProducts.forEach((dynamic) => {
    // Check if this product value already exists in any static product's value field
    const existsInStatic = staticProducts.some((staticProduct) =>
      staticProduct.value.split(',').some((val) => val.trim() === dynamic.value),
    )

    if (!existsInStatic && !allProducts.find((p) => p.key === dynamic.key)) {
      allProducts.push(dynamic)
    }
  })

  return allProducts
})

// Check if subtitle takes parameter
const subtitleTakesParam = computed(() => {
  const subtitle = SubtitlesList.find((s) => s.key === props.formData.subtitle)
  return subtitle?.takesParam || false
})

// Helper function to emit form changes
const emitFormChange = (updates) => {
  emit('form-change', { ...props.formData, ...updates })
}

// Platform management methods
const addManualPlatform = () => {
  if (!manualPlatform.value.trim()) return

  const platform = manualPlatform.value.trim()
  if (!props.formData.platformFilter.includes(platform)) {
    emitFormChange({
      platformFilter: [...props.formData.platformFilter, platform],
    })
  }

  // Clear input after adding
  manualPlatform.value = ''
}

const removePlatform = (platform) => {
  const newPlatformFilter = props.formData.platformFilter.filter((p) => p !== platform)
  emitFormChange({ platformFilter: newPlatformFilter })
}

const addManualPlatformLocation = () => {
  if (!manualPlatform.value.trim()) return

  const platform = manualPlatform.value.trim()
  if (!props.formData.platformLocations.includes(platform)) {
    emitFormChange({
      platformLocations: [...props.formData.platformLocations, platform],
    })
  }

  // Clear input after adding
  manualPlatform.value = ''
}

const removePlatformLocation = (platform) => {
  const newPlatformLocations = props.formData.platformLocations.filter((p) => p !== platform)

  // Also remove from left and right location arrays if present
  const newPlatformLocationLeft = props.formData.platformLocationLeft.filter((p) => p !== platform)
  const newPlatformLocationRight = props.formData.platformLocationRight.filter(
    (p) => p !== platform,
  )

  emitFormChange({
    platformLocations: newPlatformLocations,
    platformLocationLeft: newPlatformLocationLeft,
    platformLocationRight: newPlatformLocationRight,
  })
}

// Custom filter management methods
const addManualCustomFilter = () => {
  if (!manualCustomFilter.value.trim()) return

  const filter = manualCustomFilter.value.toUpperCase().trim()
  if (!props.formData.customFilter.includes(filter)) {
    emitFormChange({
      customFilter: [...props.formData.customFilter, filter],
    })
  }

  // Clear input after adding
  manualCustomFilter.value = ''
}

const removeCustomFilter = (filter) => {
  const newCustomFilter = props.formData.customFilter.filter((f) => f !== filter)
  emitFormChange({ customFilter: newCustomFilter })
}
</script>

<style scoped>
/* Custom range slider styles */
.slider::-webkit-slider-thumb {
  appearance: none;
  height: 15px;
  width: 15px;
  border-radius: 50%;
  background: var(--color-dark-green);
  cursor: pointer;
  border: 2px solid var(--color-light-green);
}

.slider::-moz-range-thumb {
  height: 15px;
  width: 15px;
  border-radius: 50%;
  background: var(--color-dark-green);
  cursor: pointer;
  border: 2px solid var(--color-light-green);
}

.slider::-webkit-slider-track {
  background: var(--color-slate-600, #475569);
  border-radius: 5px;
}

.slider::-moz-range-track {
  background: var(--color-slate-600, #475569);
  border-radius: 5px;
}
</style>
