import PageManager from "../theme/page-manager";

export default class ProductConfigurator extends PageManager {
  constructor(context) {
    super(context);
    console.log("context", context);
    this.accesstoken = context.credential;
  }

  onReady() {
    this.getVariants();
  }

  getVariants() {
    console.log("Access token:", this.accesstoken);

    fetch("/graphql", {
      method: "POST",
      credentials: "same-origin",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${this.accesstoken}`,
      },
      body: JSON.stringify({
        query: `
            query {
                site {
                    featuredProducts {
                        edges {
                            node {
                                name
                                options {
                                    edges {
                                        node {
                                            displayName
                                            values {
                                                edges {
                                                    node {
                                                        label
                                                    }
                                                }
                                            }
                                        }
                                    }
                                }
                                variants {
                                    edges {
                                        node {
                                            defaultImage {
                                                urlOriginal
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }
            `,
      }),
    })
      .then((response) => response.json())
      .then((data) => {
        const variants = data.data.site.featuredProducts.edges.map((edge) => ({
          name: edge.node.name,
          colors: edge.node.options.edges
            .filter((optionEdge) => optionEdge.node.displayName === "Color")
            .flatMap((optionEdge) =>
              optionEdge.node.values.edges.map((valueEdge) => valueEdge.node.label)
            ),
          images: edge.node.variants.edges.map((variantEdge) => ({
            color: variantEdge.node.defaultImage?.urlOriginal,
          })),
        }));

        console.log("Color Variants:", variants);

        variants.forEach((variant) => {
          const cardBody = document.querySelector(
            `.card-body[data-product-name="${variant.name}"]`
          );
          if (cardBody) {
            const colorContainer = cardBody.querySelector('.color-swatches-container');
            if (colorContainer) {
              // Clear any placeholder swatches
              colorContainer.innerHTML = '';
              
              // Add color swatches
              variant.colors.forEach((color, index) => {
                const swatch = document.createElement('span');
                swatch.classList.add('color-swatch');
                swatch.style.backgroundColor = color.toLowerCase();
                swatch.title = color;
                swatch.setAttribute('data-color-name', color);
                swatch.setAttribute('data-index', index);  // Store index to map to images
                colorContainer.appendChild(swatch);
              });
            }

            // Add a default image (first variant image)
            const imageContainer = cardBody.querySelector('.image-container');
            if (imageContainer) {
              const imageElement = document.createElement('img');
              imageElement.src = variant.images[0]?.color; // Default to first variant image
              imageElement.alt = `${variant.name} image`;
              imageElement.classList.add('product-image');
              imageContainer.appendChild(imageElement);
            }
          }
        });

        // Add event listener to color swatches to update image on click
        const swatches = document.querySelectorAll('.color-swatch');
        swatches.forEach((swatch) => {
          swatch.addEventListener('click', function() {
            const colorIndex = this.getAttribute('data-index');
            const correspondingImage = variants[colorIndex]?.images[0]?.color;
            console.log("Corresponding Image URL:", correspondingImage);
            // Find the image container
            const cardBody = this.closest('.card-body');
            const imageContainer = cardBody.querySelector('.image-container');

            if (imageContainer && correspondingImage) {
              // Find the image element and update its src attribute
              const imageElement = imageContainer.querySelector('img');
              if (imageElement) {
                imageElement.src = correspondingImage;
              }
            }
          });
        });
      })
      .catch((error) => {
        console.error("Error fetching variants:", error);
      });
  }
}
