<script setup>
const props = defineProps({
    level: {
        type: String,
        default: null,
        validator(value, _props) {
            return ["info", "success", "warning", "danger"].includes(value);
        },
    },
    title: {
      type: String,
      required: false
    },
    message: {
        type: [String, Array],
        required: true,
    },
});

const emit = defineEmits(["close"]);
const messages = Array.isArray(props.message) ? props.message : [props.message]
function level2bootstrap() {
    if (!props.level) {
        return "";
    }

    return `text-bg-${props.level}`;
}
</script>

<template>
    <div
        class="toast-container p-3 top-0 start-50 translate-middle-x"
        id="toastNotification"
    >
        <div class="toast fade show" :class="level2bootstrap()">
            <div class="d-flex">
                <div class="toast-body">
                    <p v-if="title" class="fw-bold border-bottom">{{ title }}</p>
                    <p v-for="message in messages" class="m-0">
                        {{ message }}
                    </p>
                </div>
                <button
                    type="button"
                    class="btn-close me-2 m-auto"
                    aria-label="Close"
                    @click="$emit('close')"
                ></button>
            </div>
        </div>
    </div>
</template>
